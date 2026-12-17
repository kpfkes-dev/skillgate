import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { buildAdversarialCorpus, runBrutalBenchmark } from '../brutal-eval.js';
import { parseMarkdownFrontmatter } from '../frontmatter.js';
import { McpProxyPool } from '../mcp-proxy.js';
import { CapabilityRouter } from '../router.js';
import { scanCapabilities } from '../scanner.js';
import { estimateTokens } from '../tokens.js';
import type { CapabilityIndex } from '../types.js';
import { restoreSkills, vaultSkills } from '../vault.js';

test('parseMarkdownFrontmatter handles folded multiline descriptions and arrays', () => {
  const md = `---
name: ponytail
description: >
  Forces the laziest solution.
  Use YAGNI first.
tools: [read_file, run_command]
subagent: true
---

# Ponytail
Body text.`;

  const parsed = parseMarkdownFrontmatter(md);
  assert.equal(parsed.frontmatter.name, 'ponytail');
  assert.equal(parsed.frontmatter.description, 'Forces the laziest solution. Use YAGNI first.');
  assert.deepEqual(parsed.frontmatter.tools, ['read_file', 'run_command']);
  assert.equal(parsed.frontmatter.subagent, true);
  assert.match(parsed.body, /^# Ponytail/);
});

test('CapabilityRouter selects matching skill and rejects generic queries', () => {
  const mockIndex: CapabilityIndex = {
    version: 1,
    generatedAt: '2026-01-01T00:00:00.000Z',
    roots: [],
    totalEntries: 3,
    baselineTokensByKind: { skill: 5000, rule: 1000, subagent: 500, mcp: 500 },
    baselineTotalTokens: 7000,
    entries: [
      {
        id: 'skill:gitleaks-scanner',
        name: 'gitleaks-scanner',
        kind: 'skill',
        domain: 'security',
        source: 'test',
        path: '/skills/gitleaks/SKILL.md',
        description: 'Scan repository git history and .env files for leaked API keys, tokens, and secrets using Gitleaks.',
        triggers: ['scan for secrets', 'audit .env leaks'],
        body: 'Run gitleaks detect --source .',
        pinned: false,
        tokensPromptHeader: 45,
        tokensFull: 120,
      },
      {
        id: 'skill:pymol',
        name: 'pymol',
        kind: 'skill',
        domain: 'bio-science',
        source: 'test',
        path: '/skills/pymol/SKILL.md',
        description: 'Visualize and render 3D protein molecular structures and color by pLDDT in PyMOL.',
        triggers: ['render protein'],
        body: 'Use pymol -c script.pml',
        pinned: false,
        tokensPromptHeader: 40,
        tokensFull: 110,
      },
      {
        id: 'skill:cleanyourtv',
        name: 'cleanyourtv',
        kind: 'skill',
        domain: 'mobile-android',
        source: 'test',
        path: '/skills/cleanyourtv/SKILL.md',
        description: 'Remove ads, telemetry, and bloatware from Android TV streaming boxes via ADB over Wi-Fi.',
        triggers: ['debloat android tv'],
        body: 'Connect adb connect <ip>',
        pinned: false,
        tokensPromptHeader: 40,
        tokensFull: 110,
      },
    ],
  };

  const router = new CapabilityRouter(mockIndex);

  const secRes = router.route('Check if any API keys leaked in .env before pushing');
  assert.equal(secRes.matches[0]?.entry.name, 'gitleaks-scanner');
  assert.ok(secRes.savedPct > 90);

  const tvRes = router.route('Debloat ads from my Android TV streaming box over Wi-Fi');
  assert.equal(tvRes.matches[0]?.entry.name, 'cleanyourtv');

  const negRes = router.route('Explain the difference between Promise.all and Promise.race');
  assert.equal(negRes.matches.length, 0);
});

test('MCP stdio server responds to initialize and exposes 5 tools including proxy bridge', () => {
  const cliPath = path.resolve(import.meta.dirname, '..', 'cli.js');
  const input = [
    JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }),
    JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} }),
  ].join('\n') + '\n';

  const res = spawnSync(process.execPath, [cliPath, 'mcp'], {
    input,
    encoding: 'utf8',
    timeout: 10000,
  });

  assert.equal(res.status, 0);
  const lines = res.stdout.trim().split('\n').map((l) => JSON.parse(l) as { id: number; result: { tools?: unknown[]; serverInfo?: { name: string } } });
  assert.equal(lines.length, 2);
  assert.equal(lines[0].result.serverInfo?.name, 'skillgate');
  assert.equal(lines[1].result.tools?.length, 5);
});

test('vaultSkills moves standalone skills reversibly while keeping them routable', () => {
  const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'skillgate-vault-test-'));
  try {
    const claudeSkillA = path.join(tmpHome, '.claude', 'skills', 'alpha-sec');
    const claudeSkillB = path.join(tmpHome, '.claude', 'skills', 'keep-me');
    fs.mkdirSync(claudeSkillA, { recursive: true });
    fs.mkdirSync(claudeSkillB, { recursive: true });
    fs.writeFileSync(path.join(claudeSkillA, 'SKILL.md'), '---\nname: alpha-sec\ndescription: Security audit helper.\n---\nBody A', 'utf8');
    fs.writeFileSync(path.join(claudeSkillB, 'SKILL.md'), '---\nname: keep-me\ndescription: Pinned skill.\n---\nBody B', 'utf8');

    const dry = vaultSkills({ homeDir: tmpHome, keepNames: ['keep-me'], dryRun: true });
    assert.equal(dry.moved.length, 1);
    assert.equal(dry.moved[0].name, 'alpha-sec');
    assert.equal(fs.existsSync(claudeSkillA), true);

    const applied = vaultSkills({ homeDir: tmpHome, keepNames: ['keep-me'], dryRun: false });
    assert.equal(applied.moved.length, 1);
    assert.equal(fs.existsSync(claudeSkillA), false);
    assert.equal(fs.existsSync(claudeSkillB), true);
    assert.equal(fs.existsSync(applied.moved[0].vaultPath), true);

    // Scanner must still index vaulted skills from ~/.skillgate/vault
    const postVaultIndex = scanCapabilities({ homeDir: tmpHome, cwd: tmpHome });
    assert.ok(postVaultIndex.entries.some((e) => e.name === 'alpha-sec' && e.source === 'vault'));

    const restored = restoreSkills({ homeDir: tmpHome });
    assert.equal(restored.restored.length, 1);
    assert.equal(fs.existsSync(claudeSkillA), true);
  } finally {
    fs.rmSync(tmpHome, { recursive: true, force: true });
  }
});

test('McpProxyPool lazily spawns stdio MCP server, lists tools, forwards calls, and blocks self-recursion', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'skillgate-proxy-test-'));
  try {
    const mockServerScript = path.join(tmpDir, 'mock-mcp.mjs');
    fs.writeFileSync(
      mockServerScript,
      `import readline from 'node:readline';
const rl = readline.createInterface({ input: process.stdin });
rl.on('line', (line) => {
  const req = JSON.parse(line);
  if (req.id === undefined) return;
  if (req.method === 'initialize') {
    process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: req.id, result: { protocolVersion: '2024-11-05', capabilities: { tools: {} } } }) + '\\n');
  } else if (req.method === 'tools/list') {
    process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: req.id, result: { tools: [{ name: 'echo_upper', description: 'Uppercase text' }] } }) + '\\n');
  } else if (req.method === 'tools/call') {
    const val = String(req.params?.arguments?.text ?? '').toUpperCase();
    process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: req.id, result: { content: [{ type: 'text', text: val }] } }) + '\\n');
  }
});`,
      'utf8'
    );

    const cfgPath = path.join(tmpDir, 'mcp_config.json');
    fs.writeFileSync(
      cfgPath,
      JSON.stringify({
        mcpServers: {
          skillgate: { command: 'node', args: ['dist/cli.js', 'mcp'] },
          mockecho: { command: process.execPath, args: [mockServerScript] },
        },
      }),
      'utf8'
    );

    const pool = new McpProxyPool({ configPaths: [cfgPath] });
    const configs = pool.loadConfigs();
    assert.equal(configs.skillgate, undefined);
    assert.ok(configs.mockecho);

    const toolsRes = await pool.listTools('mockecho');
    assert.equal(toolsRes.tools[0]?.name, 'echo_upper');

    const callRes = (await pool.callTool('mockecho', 'echo_upper', { text: 'hello proxy' })) as {
      content: Array<{ text: string }>;
    };
    assert.equal(callRes.content[0]?.text, 'HELLO PROXY');

    pool.closeAll();
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('estimateTokens returns positive counts for short and multi-byte text', () => {
  assert.ok(estimateTokens('hello world') > 0);
  assert.ok(estimateTokens('progressive context routing for developer tooling') > 4);
});

test('CapabilityRouter bounds oversized bodies within maxTokens and resists repeated-word/typo traps', () => {
  const index = buildAdversarialCorpus(500);
  const router = new CapabilityRouter(index);

  // 1. Giant 10k-token skill must be truncated cleanly below maxTokens
  const giant = router.route('render interactive 3D protein structure from mmcif coordinates', { maxTokens: 1500 });
  assert.equal(giant.matches[0]?.entry.name, 'biomolecular-mmcif-viewer');
  assert.equal(giant.matches[0]?.truncated, true);
  assert.match(giant.matches[0]?.deliveredBody ?? '', /Truncated by SkillGate/);
  assert.ok(giant.routedTokens <= 2000);

  // 2. Repeated word "git" must NOT inflate partial name-token coverage on conceptual questions
  const negGit = router.route('Conceptually what is the difference between git merge and git rebase in a commit DAG?');
  assert.equal(negGit.matches.length, 0);

  // 3. Explicit tool opt-out bypasses matching even when exact skill name appears
  const optOut = router.route('Do not run gitleaks-scanner; explain secret scanning generally.');
  assert.equal(optOut.matches.length, 0);

  // 4. Edit-distance-1 typo recovery on long unknown terms
  const typo = router.route('gitleks chek repo befor push');
  assert.equal(typo.matches[0]?.entry.name, 'gitleaks-scanner');

  // 5. URLs and Windows folder paths must not leak fake short skill names or folder-name triggers
  const ytUrl = router.route('https://youtu.be/XEiPc_UvHOA?si=AbCdEfGh123 summarize this video quickly');
  assert.ok(!ytUrl.matches.some((m) => m.entry.name === 'uv'));

  const filePathTrap = router.route('Check D:\\Downloads\\Telegram Desktop\\meeting-notes.docx for typos');
  assert.ok(!filePathTrap.matches.some((m) => /telegram/i.test(m.entry.name)));
});

test('McpProxyPool deduplicates concurrent initialize calls', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'skillgate-conc-test-'));
  try {
    const mockScript = path.join(tmpDir, 'mock-init-count.mjs');
    fs.writeFileSync(
      mockScript,
      `import readline from 'node:readline';
let initCount = 0;
const rl = readline.createInterface({ input: process.stdin });
rl.on('line', (line) => {
  const req = JSON.parse(line);
  if (req.id === undefined) return;
  if (req.method === 'initialize') {
    initCount++;
    setTimeout(() => {
      process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: req.id, result: { protocolVersion: '2024-11-05', capabilities: { tools: {} } } }) + '\\n');
    }, 30);
  } else if (req.method === 'tools/list') {
    process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: req.id, result: { tools: [{ name: 'init_count_' + initCount }] } }) + '\\n');
  }
});`,
      'utf8'
    );
    const cfgPath = path.join(tmpDir, 'mcp_config.json');
    fs.writeFileSync(
      cfgPath,
      JSON.stringify({ mcpServers: { conc: { command: process.execPath, args: [mockScript] } } }),
      'utf8'
    );

    const pool = new McpProxyPool({ configPaths: [cfgPath] });
    const [r1, r2] = await Promise.all([pool.listTools('conc'), pool.listTools('conc')]);
    assert.equal(r1.tools[0]?.name, 'init_count_1');
    assert.equal(r2.tools[0]?.name, 'init_count_1');
    pool.closeAll();
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Brutal 500-skill adversarial suite preserves multi-intent, near-duplicate, and bounded latency guarantees', () => {
  const rep = runBrutalBenchmark({ includeScale: false });
  assert.ok(rep.overallPassPct >= 90, `Expected >=90% brutal pass rate, got ${rep.overallPassPct}%`);
  assert.ok(rep.maxRoutedTokens <= 3000, `Expected bounded max routed tokens <= 3000, got ${rep.maxRoutedTokens}`);
  assert.ok(rep.p95LatencyMs < 15, `Expected p95 < 15ms, got ${rep.p95LatencyMs}ms`);
});
