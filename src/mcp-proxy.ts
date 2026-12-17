import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';

export interface McpServerConfig {
  command?: string;
  args?: string[];
  env?: Record<string, string>;
  url?: string;
  serverUrl?: string;
  disabled?: boolean;
  description?: string;
}

interface PendingRpc {
  resolve: (value: unknown) => void;
  reject: (err: Error) => void;
  timer: NodeJS.Timeout;
}

class StdioMcpClient {
  private proc: ChildProcessWithoutNullStreams;
  private nextId = 1;
  private pending = new Map<number, PendingRpc>();
  private initialized = false;
  private initPromise: Promise<void> | null = null;
  private closed = false;

  constructor(
    public readonly name: string,
    private readonly config: McpServerConfig
  ) {
    if (!config.command) {
      throw new Error(`MCP server "${name}" has no stdio command configured.`);
    }

    const useShell =
      process.platform === 'win32' && !/\.(exe|com)$/i.test(config.command);

    this.proc = spawn(config.command, config.args ?? [], {
      stdio: ['pipe', 'pipe', 'pipe'],
      shell: useShell,
      env: { ...process.env, ...(config.env ?? {}) },
      windowsHide: true,
    });

    this.proc.stdin.on('error', (err) => {
      this.rejectAll(new Error(`Upstream MCP "${this.name}" stdin error: ${err.message}`));
    });

    const rl = readline.createInterface({ input: this.proc.stdout, crlfDelay: Infinity });
    rl.on('line', (line) => {
      const trimmed = line.trim();
      if (!trimmed.startsWith('{')) return;
      let msg: { id?: number; result?: unknown; error?: { message?: string; code?: number } };
      try {
        msg = JSON.parse(trimmed) as { id?: number; result?: unknown; error?: { message?: string; code?: number } };
      } catch {
        return;
      }

      if (typeof msg.id !== 'number') return;
      const waiter = this.pending.get(msg.id);
      if (!waiter) return;
      this.pending.delete(msg.id);
      clearTimeout(waiter.timer);

      if (msg.error) {
        waiter.reject(new Error(`Upstream MCP "${this.name}" error: ${msg.error.message ?? JSON.stringify(msg.error)}`));
      } else {
        waiter.resolve(msg.result);
      }
    });

    this.proc.on('exit', (code) => {
      this.rejectAll(new Error(`Upstream MCP "${this.name}" exited (code=${code ?? 'null'}).`));
    });

    this.proc.on('error', (err) => {
      this.rejectAll(err);
    });
  }

  private rejectAll(err: Error): void {
    this.closed = true;
    for (const [id, waiter] of this.pending.entries()) {
      clearTimeout(waiter.timer);
      waiter.reject(err);
      this.pending.delete(id);
    }
  }

  public isAlive(): boolean {
    return !this.closed;
  }

  public async ensureInitialized(): Promise<void> {
    if (this.initialized) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      try {
        await this.request('initialize', {
          protocolVersion: '2024-11-05',
          capabilities: {},
          clientInfo: { name: 'skillgate-proxy', version: '0.2.1' },
        });
        this.notify('notifications/initialized', {});
        this.initialized = true;
      } finally {
        this.initPromise = null;
      }
    })();

    return this.initPromise;
  }

  public notify(method: string, params: Record<string, unknown>): void {
    if (this.closed) return;
    this.proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', method, params }) + '\n');
  }

  public request(method: string, params: Record<string, unknown>, timeoutMs = 20000): Promise<unknown> {
    if (this.closed) {
      return Promise.reject(new Error(`Upstream MCP "${this.name}" is closed.`));
    }

    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`Upstream MCP "${this.name}" timed out calling "${method}" after ${timeoutMs}ms.`));
      }, timeoutMs);

      this.pending.set(id, { resolve, reject, timer });
      this.proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
    });
  }

  public close(): void {
    if (this.closed) return;
    this.rejectAll(new Error(`Upstream MCP "${this.name}" closed.`));
    try {
      this.proc.kill();
    } catch {
      // ignore already exited child
    }
  }
}

export class McpProxyPool {
  private clients = new Map<string, StdioMcpClient>();
  private configPaths: string[];

  constructor(options: { homeDir?: string; cwd?: string; configPaths?: string[] } = {}) {
    if (options.configPaths) {
      this.configPaths = options.configPaths;
    } else {
      const home = options.homeDir ?? os.homedir();
      const cwd = options.cwd ?? process.cwd();
      this.configPaths = [
        path.join(home, '.gemini', 'config', 'mcp_config.json'),
        path.join(home, '.claude', '.mcp.json'),
        path.join(home, '.claude.json'),
        path.join(home, '.codex', 'mcp_config.json'),
        path.join(home, '.config', 'opencode', 'mcp_config.json'),
        path.join(cwd, '.mcp.json'),
      ];
    }
  }

  public loadConfigs(): Record<string, McpServerConfig> {
    const merged: Record<string, McpServerConfig> = {};
    for (const filePath of this.configPaths) {
      if (!fs.existsSync(filePath)) continue;
      try {
        const raw = JSON.parse(fs.readFileSync(filePath, 'utf8')) as {
          mcpServers?: Record<string, McpServerConfig>;
        };
        for (const [name, cfg] of Object.entries(raw.mcpServers ?? {})) {
          if (!cfg || cfg.disabled) continue;
          // Prevent recursive proxy calls back into SkillGate itself
          if (/^skillgate(-mcp)?$/i.test(name)) continue;
          if (cfg.args?.some((a) => /^(@[^/]+\/)?skillgate(-mcp)?(@.*)?$/i.test(a.trim()))) continue;
          merged[name] = cfg;
        }
      } catch {
        // ignore unreadable config files
      }
    }
    return merged;
  }

  private async getClient(serverName: string): Promise<StdioMcpClient> {
    const existing = this.clients.get(serverName);
    if (existing && existing.isAlive()) {
      await existing.ensureInitialized();
      return existing;
    }

    const configs = this.loadConfigs();
    const cfg = configs[serverName];
    if (!cfg) {
      const known = Object.keys(configs);
      throw new Error(
        `MCP server "${serverName}" not found. Available: ${known.length > 0 ? known.join(', ') : '(none)'}`
      );
    }

    if (cfg.url || cfg.serverUrl) {
      throw new Error(
        `MCP server "${serverName}" uses remote HTTP (${cfg.url ?? cfg.serverUrl}); stdio proxy currently forwards local stdio servers only.`
      );
    }

    const client = new StdioMcpClient(serverName, cfg);
    this.clients.set(serverName, client);
    await client.ensureInitialized();
    return client;
  }

  public async listTools(serverName: string): Promise<{ tools: Array<{ name: string; description?: string; inputSchema?: unknown }> }> {
    const client = await this.getClient(serverName);
    return (await client.request('tools/list', {})) as {
      tools: Array<{ name: string; description?: string; inputSchema?: unknown }>;
    };
  }

  public async callTool(serverName: string, toolName: string, args: Record<string, unknown> = {}): Promise<unknown> {
    const client = await this.getClient(serverName);
    return await client.request('tools/call', { name: toolName, arguments: args });
  }

  public closeAll(): void {
    for (const client of this.clients.values()) {
      client.close();
    }
    this.clients.clear();
  }
}
