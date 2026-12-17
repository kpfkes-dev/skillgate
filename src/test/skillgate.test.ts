import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import test from 'node:test';
import { parseMarkdownFrontmatter } from '../frontmatter.js';
import { CapabilityRouter } from '../router.js';
import { estimateTokens } from '../tokens.js';
import type { CapabilityIndex } from '../types.js';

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

  const ruRes = router.route('Удали рекламу с приставки Android TV по Wi-Fi');
  assert.equal(ruRes.matches[0]?.entry.name, 'cleanyourtv');

  const negRes = router.route('Explain the difference between Promise.all and Promise.race');
  assert.equal(negRes.matches.length, 0);
});

test('MCP stdio server responds to initialize and tools/list', () => {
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
  assert.equal(lines[1].result.tools?.length, 3);
});

test('estimateTokens returns positive counts for EN and Cyrillic text', () => {
  assert.ok(estimateTokens('hello world') > 0);
  assert.ok(estimateTokens('привет мир проверка токенов') > 4);
});
