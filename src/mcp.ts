import readline from 'node:readline';
import { McpProxyPool } from './mcp-proxy.js';
import { CapabilityRouter } from './router.js';
import { getDefaultIndexPath, loadIndex, saveIndex, scanCapabilities } from './scanner.js';
import type { CapabilityKind } from './types.js';

interface JsonRpcRequest {
  jsonrpc: '2.0';
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

const PROTOCOL_VERSION = '2024-11-05';

export function getOrBuildRouter(indexPath = getDefaultIndexPath()): CapabilityRouter {
  let index = loadIndex(indexPath);
  if (!index) {
    index = scanCapabilities();
    saveIndex(index, indexPath);
  }
  return new CapabilityRouter(index);
}

export function startMcpServer(
  indexPath = getDefaultIndexPath(),
  proxyPool = new McpProxyPool()
): void {
  const router = getOrBuildRouter(indexPath);
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });

  const send = (payload: unknown): void => {
    process.stdout.write(JSON.stringify(payload) + '\n');
  };

  rl.on('line', (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;

    let req: JsonRpcRequest;
    try {
      req = JSON.parse(trimmed) as JsonRpcRequest;
    } catch {
      send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
      return;
    }

    if (req.id === undefined || req.id === null) {
      return;
    }

    void handleRpcMethod(router, proxyPool, req.method, req.params ?? {})
      .then((result) => {
        send({ jsonrpc: '2.0', id: req.id, result });
      })
      .catch((err) => {
        const message = err instanceof Error ? err.message : String(err);
        send({ jsonrpc: '2.0', id: req.id, error: { code: -32603, message } });
      });
  });

  rl.on('close', () => {
    proxyPool.closeAll();
  });

  process.on('SIGINT', () => {
    proxyPool.closeAll();
    process.exit(0);
  });
  process.on('SIGTERM', () => {
    proxyPool.closeAll();
    process.exit(0);
  });
}

async function handleRpcMethod(
  router: CapabilityRouter,
  proxyPool: McpProxyPool,
  method: string,
  params: Record<string, unknown>
): Promise<unknown> {
  if (method === 'initialize') {
    return {
      protocolVersion: PROTOCOL_VERSION,
      capabilities: { tools: {} },
      serverInfo: { name: 'skillgate', version: '0.2.1' },
    };
  }

  if (method === 'ping') {
    return {};
  }

  if (method === 'tools/list') {
    return {
      tools: [
        {
          name: 'skillgate_route',
          description:
            'Find and load only the exact skills, rules, subagents, or MCP descriptors relevant to the user task. Call before starting specialized domain tasks.',
          inputSchema: {
            type: 'object',
            properties: {
              query: { type: 'string', description: 'User request or technical intent.' },
              files: {
                type: 'array',
                items: { type: 'string' },
                description: 'Optional workspace filenames for domain disambiguation.',
              },
              kinds: {
                type: 'array',
                items: { type: 'string', enum: ['skill', 'rule', 'subagent', 'mcp'] },
                description: 'Optional filter by capability kind.',
              },
              maxResults: { type: 'number', description: 'Max entries to return (default 3).' },
            },
            required: ['query'],
          },
        },
        {
          name: 'skillgate_get',
          description: 'Fetch the full instructions of a specific skill, rule, or subagent by exact name.',
          inputSchema: {
            type: 'object',
            properties: {
              name: { type: 'string', description: 'Exact capability name.' },
            },
            required: ['name'],
          },
        },
        {
          name: 'skillgate_catalog',
          description: 'List installed capability domains and names in a compact overview.',
          inputSchema: {
            type: 'object',
            properties: {},
          },
        },
        {
          name: 'skillgate_mcp_tools',
          description:
            'Lazily inspect tools exposed by an external stdio MCP server without loading its schemas at session startup.',
          inputSchema: {
            type: 'object',
            properties: {
              server: { type: 'string', description: 'Configured MCP server name.' },
            },
            required: ['server'],
          },
        },
        {
          name: 'skillgate_mcp_call',
          description:
            'Lazily spawn/reuse an external stdio MCP server and invoke one of its tools on demand.',
          inputSchema: {
            type: 'object',
            properties: {
              server: { type: 'string', description: 'Configured MCP server name.' },
              tool: { type: 'string', description: 'Tool name exposed by that server.' },
              arguments: { type: 'object', description: 'JSON arguments for the upstream tool.' },
            },
            required: ['server', 'tool'],
          },
        },
      ],
    };
  }

  if (method === 'tools/call') {
    const toolName = String(params.name ?? '');
    const args = (params.arguments ?? {}) as Record<string, unknown>;

    if (toolName === 'skillgate_catalog') {
      return {
        content: [{ type: 'text', text: router.renderCatalog() }],
      };
    }

    if (toolName === 'skillgate_get') {
      const name = String(args.name ?? '').trim();
      const entry = router.getByName(name);
      if (!entry) {
        return {
          content: [{ type: 'text', text: `Capability "${name}" not found.` }],
          isError: true,
        };
      }
      return {
        content: [
          {
            type: 'text',
            text: `# ${entry.name} [${entry.kind} | ${entry.domain}]\nPath: ${entry.path}\n\n${entry.body}`,
          },
        ],
      };
    }

    if (toolName === 'skillgate_route') {
      const query = String(args.query ?? '').trim();
      const files = Array.isArray(args.files) ? args.files.map(String) : undefined;
      const kinds = Array.isArray(args.kinds) ? (args.kinds.map(String) as CapabilityKind[]) : undefined;
      const maxResults = typeof args.maxResults === 'number' ? args.maxResults : 3;

      const res = router.route(query, { projectFiles: files, kinds, maxResults });
      if (res.matches.length === 0) {
        return {
          content: [
            {
              type: 'text',
              text: `No specialized capability matched (${res.latencyMs} ms). Proceed with standard reasoning.`,
            },
          ],
        };
      }

      const blocks = res.matches.map(
        (m, idx) =>
          `## [${idx + 1}] ${m.entry.name} (${m.entry.kind}, score=${m.score}, reason=${m.reason})\nPath: ${m.entry.path}\n\n${m.deliveredBody ?? m.entry.body}`
      );
      const header = `Routed ${res.matches.length} capabilities in ${res.latencyMs} ms (tokens: ${res.routedTokens} vs baseline ${res.baselineTokens}, saved ${res.savedPct}%).\n\n`;
      return {
        content: [{ type: 'text', text: header + blocks.join('\n\n---\n\n') }],
      };
    }

    if (toolName === 'skillgate_mcp_tools') {
      const server = String(args.server ?? '').trim();
      const res = await proxyPool.listTools(server);
      return {
        content: [{ type: 'text', text: JSON.stringify(res.tools ?? [], null, 2) }],
      };
    }

    if (toolName === 'skillgate_mcp_call') {
      const server = String(args.server ?? '').trim();
      const upstreamTool = String(args.tool ?? '').trim();
      const toolArgs = (args.arguments ?? {}) as Record<string, unknown>;
      return await proxyPool.callTool(server, upstreamTool, toolArgs);
    }

    throw new Error(`Unknown tool: ${toolName}`);
  }

  throw new Error(`Method not found: ${method}`);
}
