import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { extractFirstHeadingOrSummary, parseMarkdownFrontmatter } from './frontmatter.js';
import { estimateTokens } from './tokens.js';
import type { CapabilityDomain, CapabilityEntry, CapabilityIndex, CapabilityKind } from './types.js';

export interface ScanOptions {
  homeDir?: string;
  cwd?: string;
  extraRoots?: string[];
  pinnedNames?: string[];
}

const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  '.system',
  '.tmp',
  'tmp',
  'cache',
  'vendor_imports',
  '.sandbox',
  '.sandbox-bin',
  '.sandbox-secrets',
  '.plugin-appserver',
  '.remote-plugin-install-staging',
  'archived_sessions',
  'sessions',
  'archive_disabled',
  'skills-backup-full',
  'skills-security-archive',
]);

function walkMarkdownFiles(dir: string, predicate: (filePath: string) => boolean, maxDepth = 5): string[] {
  const results: string[] = [];
  if (!fs.existsSync(dir)) return results;

  function visit(current: string, depth: number): void {
    if (depth > maxDepth) return;
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(current, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      if (SKIP_DIRS.has(entry.name) || entry.name.startsWith('_backup')) continue;
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        visit(fullPath, depth + 1);
      } else if (entry.isFile() && predicate(fullPath)) {
        results.push(fullPath);
      }
    }
  }

  visit(dir, 0);
  return results;
}

export function inferDomain(name: string, description: string, filePath: string): CapabilityDomain {
  const hay = `${name} ${description} ${filePath}`.toLowerCase();

  if (/(gitleaks|pentest|security|audit|sast|dast|semgrep|owasp|zap|guardrail|post-quantum|malware|ioc|cloud-storage-access|api-gateway-access|agentshield)/.test(hay)) {
    return 'security';
  }
  if (/(netlify|vercel|cloudflare|supabase|deploy|edge-function|serverless)/.test(hay)) {
    return 'cloud-deploy';
  }
  if (/(alphafold|protein|pdb|pymol|uniprot|interpro|reactome|string-database|ncbi|biomolecular|foldseek|structural-biology|genomics|kinome)/.test(hay)) {
    return 'bio-science';
  }
  if (/(kling|fal-|genmedia|elevenlabs|remotion|video|cinematography|character-design|character-sheet|ugc|reels|storyboard|storytelling|motiscope|youtube-analyzer|watch-video)/.test(hay)) {
    return 'media-gen';
  }
  if (/(android|adb|compose-preview|cleanyourtv|device-hub)/.test(hay)) {
    return 'mobile-android';
  }
  if (/(reverse-engineer|rea\b|binary|ghidra|frida|decompile|rizin|gdb)/.test(hay)) {
    return 'reverse-eng';
  }
  if (/(win-ui|ui-qa|hallmark|archify|generative_ui|3d-scene|frontend|desktop)/.test(hay)) {
    return 'desktop-ui';
  }
  if (/(telegram|email-manager|gmail|imap|smtp)/.test(hay)) {
    return 'comms';
  }
  if (/(1688|sourcing|ua-product|rozetka|prom\.ua|chrome-devtools|browser)/.test(hay)) {
    return 'sourcing-web';
  }
  if (/(automation|workflow|schedule|skill-creator|migrate-|plugin|agy-|antigravity-guide|antigravity-history|codeburn|conversations)/.test(hay)) {
    return 'automation';
  }
  if (/(ponytail|tdd|code-review|diagnosing-bugs|debugger|architect|modern-go|context7|routine-worker)/.test(hay)) {
    return 'code-quality';
  }
  return 'general';
}

function extractTriggerPhrases(description: string): string[] {
  const triggers: string[] = [];
  const quoted = description.match(/"([^"]{2,40})"/g);
  if (quoted) {
    for (const q of quoted) {
      triggers.push(q.slice(1, -1).toLowerCase());
    }
  }
  return Array.from(new Set(triggers));
}

function parseSkillFile(filePath: string, source: string, pinnedSet: Set<string>): CapabilityEntry | null {
  let raw: string;
  try {
    raw = fs.readFileSync(filePath, 'utf8');
  } catch {
    return null;
  }

  const { frontmatter, body } = parseMarkdownFrontmatter(raw);
  const parentDirName = path.basename(path.dirname(filePath));
  const name = typeof frontmatter.name === 'string' && frontmatter.name.trim()
    ? frontmatter.name.trim()
    : parentDirName;
  const description = typeof frontmatter.description === 'string' && frontmatter.description.trim()
    ? frontmatter.description.trim()
    : extractFirstHeadingOrSummary(body);

  const promptHeader = `- ${name} (${filePath}): ${description}`;
  return {
    id: `skill:${name}`,
    name,
    kind: 'skill',
    domain: inferDomain(name, description, filePath),
    source,
    path: filePath,
    description,
    triggers: extractTriggerPhrases(description),
    body,
    pinned: pinnedSet.has(name),
    tokensPromptHeader: estimateTokens(promptHeader),
    tokensFull: estimateTokens(raw),
  };
}

function parseSubagentFile(filePath: string, source: string, pinnedSet: Set<string>): CapabilityEntry | null {
  let raw: string;
  try {
    raw = fs.readFileSync(filePath, 'utf8');
  } catch {
    return null;
  }

  const { frontmatter, body } = parseMarkdownFrontmatter(raw);
  const fallbackName = path.basename(filePath, path.extname(filePath));
  const name = typeof frontmatter.name === 'string' && frontmatter.name.trim()
    ? frontmatter.name.trim()
    : fallbackName;
  const description = typeof frontmatter.description === 'string' && frontmatter.description.trim()
    ? frontmatter.description.trim()
    : extractFirstHeadingOrSummary(body);

  const promptHeader = `- ${name}: ${description}`;
  return {
    id: `subagent:${name}`,
    name,
    kind: 'subagent',
    domain: inferDomain(name, description, filePath),
    source,
    path: filePath,
    description,
    triggers: extractTriggerPhrases(description),
    body,
    pinned: pinnedSet.has(name),
    tokensPromptHeader: estimateTokens(promptHeader),
    tokensFull: estimateTokens(raw),
  };
}

function parseRuleFile(filePath: string, source: string, pinnedSet: Set<string>): CapabilityEntry | null {
  let raw: string;
  try {
    raw = fs.readFileSync(filePath, 'utf8');
  } catch {
    return null;
  }

  const trimmed = raw.trim();
  if (!trimmed) return null;

  const { frontmatter, body } = parseMarkdownFrontmatter(trimmed);
  const baseName = path.basename(filePath, path.extname(filePath));
  const pluginDir = baseName === 'AGENTS' ? path.basename(path.dirname(path.dirname(filePath))) : '';
  const name = typeof frontmatter.name === 'string' && frontmatter.name.trim()
    ? frontmatter.name.trim()
    : pluginDir ? `${pluginDir}-rules` : baseName;
  const description = typeof frontmatter.description === 'string' && frontmatter.description.trim()
    ? frontmatter.description.trim()
    : extractFirstHeadingOrSummary(body);

  const isMentorOrCore = /ruthless|mentor|00-|core-execution/i.test(name);
  const pinned = pinnedSet.has(name) || isMentorOrCore;
  const fullTokens = estimateTokens(trimmed);

  return {
    id: `rule:${name}`,
    name,
    kind: 'rule',
    domain: inferDomain(name, `${description}\n${body.slice(0, 400)}`, filePath),
    source,
    path: filePath,
    description,
    triggers: extractTriggerPhrases(description),
    body,
    pinned,
    tokensPromptHeader: fullTokens,
    tokensFull: fullTokens,
  };
}

function parseMcpConfig(filePath: string, source: string, pinnedSet: Set<string>): CapabilityEntry[] {
  let raw: string;
  try {
    raw = fs.readFileSync(filePath, 'utf8');
  } catch {
    return [];
  }

  let parsed: { mcpServers?: Record<string, { command?: string; args?: string[]; url?: string; serverUrl?: string; description?: string; disabled?: boolean }> };
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }

  const servers = parsed.mcpServers ?? {};
  const entries: CapabilityEntry[] = [];

  for (const [serverName, cfg] of Object.entries(servers)) {
    if (!cfg || cfg.disabled) continue;
    const transport = cfg.url || cfg.serverUrl ? 'remote-http' : `stdio:${cfg.command ?? 'binary'}`;
    const desc = cfg.description?.trim() || `MCP server "${serverName}" (${transport}).`;
    const header = `- mcp:${serverName} (${transport}): ${desc}`;
    entries.push({
      id: `mcp:${serverName}`,
      name: serverName,
      kind: 'mcp',
      domain: inferDomain(serverName, desc, filePath),
      source,
      path: filePath,
      description: desc,
      triggers: [serverName.toLowerCase()],
      body: `MCP Server: ${serverName}\nTransport: ${transport}\nConfig: ${filePath}`,
      pinned: pinnedSet.has(serverName),
      tokensPromptHeader: estimateTokens(header),
      tokensFull: estimateTokens(header),
    });
  }

  return entries;
}

export function scanCapabilities(options: ScanOptions = {}): CapabilityIndex {
  const home = options.homeDir ?? os.homedir();
  const cwd = options.cwd ?? process.cwd();
  const pinnedSet = new Set(options.pinnedNames ?? []);
  const byId = new Map<string, CapabilityEntry>();
  const scannedRoots: string[] = [];

  const register = (entry: CapabilityEntry | null): void => {
    if (!entry) return;
    byId.set(entry.id, entry);
  };

  const scanRootSet: Array<{ label: string; root: string }> = [
    { label: 'antigravity-global', root: path.join(home, '.gemini', 'config') },
    { label: 'claude-global', root: path.join(home, '.claude') },
    { label: 'codex-global', root: path.join(home, '.codex') },
    { label: 'agents-global', root: path.join(home, '.agents') },
    { label: 'opencode-global', root: path.join(home, '.config', 'opencode') },
    { label: 'pi-global', root: path.join(home, '.pi') },
    { label: 'workspace-claude', root: path.join(cwd, '.claude') },
    { label: 'workspace-gemini', root: path.join(cwd, '.gemini') },
    { label: 'workspace-agents', root: path.join(cwd, '.agents') },
  ];

  for (const extra of options.extraRoots ?? []) {
    scanRootSet.push({ label: 'custom', root: extra });
  }

  const defaultVaultRoot = path.join(home, '.skillgate', 'vault');
  if (fs.existsSync(defaultVaultRoot) && !(options.extraRoots ?? []).some((r) => path.resolve(r) === path.resolve(defaultVaultRoot))) {
    scanRootSet.push({ label: 'vault', root: defaultVaultRoot });
  }

  for (const { label, root } of scanRootSet) {
    if (!fs.existsSync(root)) continue;
    scannedRoots.push(root);

    // Only walk active customization directories so staging/tmp/cache directories are never polluted.
    const customizationSubdirs = ['skills', 'plugins', 'rules', 'agents']
      .map((sub) => path.join(root, sub))
      .filter((p) => fs.existsSync(p));

    const searchDirs = customizationSubdirs.length > 0 ? customizationSubdirs : (label === 'custom' ? [root] : []);

    for (const subRoot of searchDirs) {
      const skillFiles = walkMarkdownFiles(
        subRoot,
        (fp) => path.basename(fp).toUpperCase() === 'SKILL.MD',
        5
      );
      for (const sf of skillFiles) {
        register(parseSkillFile(sf, label, pinnedSet));
      }

      const agentFiles = walkMarkdownFiles(
        subRoot,
        (fp) => fp.endsWith('.md') && path.basename(path.dirname(fp)) === 'agents',
        4
      );
      for (const af of agentFiles) {
        register(parseSubagentFile(af, label, pinnedSet));
      }

      const ruleFiles = walkMarkdownFiles(
        subRoot,
        (fp) => fp.endsWith('.md') && path.basename(path.dirname(fp)) === 'rules',
        4
      );
      for (const rf of ruleFiles) {
        register(parseRuleFile(rf, label, pinnedSet));
      }
    }

    for (const mcpName of ['mcp_config.json', '.mcp.json']) {
      const mcpPath = path.join(root, mcpName);
      if (fs.existsSync(mcpPath)) {
        for (const m of parseMcpConfig(mcpPath, label, pinnedSet)) {
          register(m);
        }
      }
    }
  }

  for (const doc of ['AGENTS.md', 'CLAUDE.md']) {
    const p = path.join(cwd, doc);
    if (fs.existsSync(p)) {
      scannedRoots.push(p);
      register(parseRuleFile(p, 'workspace-root', pinnedSet));
    }
  }
  const cwdMcp = path.join(cwd, '.mcp.json');
  if (fs.existsSync(cwdMcp)) {
    scannedRoots.push(cwdMcp);
    for (const m of parseMcpConfig(cwdMcp, 'workspace-root', pinnedSet)) {
      register(m);
    }
  }

  const entries = Array.from(byId.values()).sort((a, b) => a.id.localeCompare(b.id));
  const baselineTokensByKind: Record<CapabilityKind, number> = {
    skill: 0,
    rule: 0,
    subagent: 0,
    mcp: 0,
  };

  for (const e of entries) {
    baselineTokensByKind[e.kind] += e.tokensPromptHeader;
  }

  const baselineTotalTokens =
    baselineTokensByKind.skill +
    baselineTokensByKind.rule +
    baselineTokensByKind.subagent +
    baselineTokensByKind.mcp;

  return {
    version: 1,
    generatedAt: new Date().toISOString(),
    roots: Array.from(new Set(scannedRoots)),
    totalEntries: entries.length,
    baselineTokensByKind,
    baselineTotalTokens,
    entries,
  };
}

export function getDefaultIndexPath(): string {
  return path.join(os.homedir(), '.skillgate', 'index.json');
}

export function saveIndex(index: CapabilityIndex, filePath = getDefaultIndexPath()): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(index, null, 2), 'utf8');
}

export function loadIndex(filePath = getDefaultIndexPath()): CapabilityIndex | null {
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8')) as CapabilityIndex;
  } catch {
    return null;
  }
}
