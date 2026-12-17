import fs from 'node:fs';
import { DEFAULT_EVAL_CASES, type EvalCase } from './eval-cases.js';
import { CapabilityRouter } from './router.js';
import type { CapabilityIndex } from './types.js';

export interface EvalCaseOutcome {
  id: string;
  category: EvalCase['category'];
  query: string;
  expectedAnyOf: string[];
  matched: string[];
  topScore: number;
  passed: boolean;
  recallAt1: boolean;
  recallAt3: boolean;
  falsePositive: boolean;
  baselineTokens: number;
  routedTokens: number;
  savedTokens: number;
  savedPct: number;
  latencyMs: number;
  featuredInReadme: boolean;
}

export interface EvalSummary {
  generatedAt: string;
  totalCapabilities: number;
  baselineTotalTokens: number;
  baselineBreakdown: Record<string, number>;
  totalCases: number;
  positiveCases: number;
  negativeCases: number;
  recallAt1Pct: number;
  recallAt3Pct: number;
  negativePassPct: number;
  overallPassPct: number;
  avgRoutedTokens: number;
  avgSavedTokens: number;
  avgSavedPct: number;
  p50LatencyMs: number;
  p95LatencyMs: number;
  outcomes: EvalCaseOutcome[];
}

export function runEvalSuite(index: CapabilityIndex, cases: EvalCase[] = DEFAULT_EVAL_CASES): EvalSummary {
  const router = new CapabilityRouter(index);
  const outcomes: EvalCaseOutcome[] = [];

  for (const c of cases) {
    const res = router.route(c.query, {
      projectFiles: c.projectFiles,
      maxResults: 3,
      maxTokens: 2600,
    });

    const matchedNames = res.matches.map((m) => m.entry.name);
    const isNegative = c.expectedAnyOf.length === 0;
    const expectedSet = new Set(c.expectedAnyOf.map((s) => s.toLowerCase()));

    const hitAt1 = !isNegative && matchedNames.length > 0 && expectedSet.has(matchedNames[0].toLowerCase());
    const hitAt3 = !isNegative && matchedNames.some((n) => expectedSet.has(n.toLowerCase()));
    const falsePositive = isNegative && matchedNames.length > 0;
    const passed = isNegative ? !falsePositive : hitAt3;

    outcomes.push({
      id: c.id,
      category: c.category,
      query: c.query,
      expectedAnyOf: c.expectedAnyOf,
      matched: matchedNames,
      topScore: res.matches[0]?.score ?? 0,
      passed,
      recallAt1: hitAt1,
      recallAt3: hitAt3,
      falsePositive,
      baselineTokens: res.baselineTokens,
      routedTokens: res.routedTokens,
      savedTokens: res.savedTokens,
      savedPct: res.savedPct,
      latencyMs: res.latencyMs,
      featuredInReadme: Boolean(c.featuredInReadme),
    });
  }

  const positive = outcomes.filter((o) => o.category !== 'negative');
  const negative = outcomes.filter((o) => o.category === 'negative');
  const latencies = outcomes.map((o) => o.latencyMs).sort((a, b) => a - b);

  const avgRoutedTokens = Math.round(outcomes.reduce((a, o) => a + o.routedTokens, 0) / outcomes.length);
  const avgSavedTokens = Math.round(outcomes.reduce((a, o) => a + o.savedTokens, 0) / outcomes.length);
  const avgSavedPct = Number((outcomes.reduce((a, o) => a + o.savedPct, 0) / outcomes.length).toFixed(1));

  return {
    generatedAt: new Date().toISOString(),
    totalCapabilities: index.totalEntries,
    baselineTotalTokens: index.baselineTotalTokens,
    baselineBreakdown: index.baselineTokensByKind,
    totalCases: outcomes.length,
    positiveCases: positive.length,
    negativeCases: negative.length,
    recallAt1Pct: Number(((positive.filter((o) => o.recallAt1).length / Math.max(1, positive.length)) * 100).toFixed(1)),
    recallAt3Pct: Number(((positive.filter((o) => o.recallAt3).length / Math.max(1, positive.length)) * 100).toFixed(1)),
    negativePassPct: Number(((negative.filter((o) => o.passed).length / Math.max(1, negative.length)) * 100).toFixed(1)),
    overallPassPct: Number(((outcomes.filter((o) => o.passed).length / Math.max(1, outcomes.length)) * 100).toFixed(1)),
    avgRoutedTokens,
    avgSavedTokens,
    avgSavedPct,
    p50LatencyMs: percentile(latencies, 0.5),
    p95LatencyMs: percentile(latencies, 0.95),
    outcomes,
  };
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.floor(sorted.length * p));
  return sorted[idx];
}

export function renderBenchmarkSvg(summary: EvalSummary): string {
  const featured = summary.outcomes.filter((o) => o.featuredInReadme).slice(0, 10);
  const rows = featured.length > 0 ? featured : summary.outcomes.slice(0, 10);

  const width = 960;
  const rowHeight = 42;
  const topPad = 108;
  const bottomPad = 48;
  const height = topPad + rows.length * rowHeight + bottomPad;
  const labelX = 24;
  const barStartX = 240;
  const maxBarWidth = 490;
  const maxTokens = Math.max(summary.baselineTotalTokens, 1000);

  const fmt = (n: number): string => n.toLocaleString('en-US');

  const barLines: string[] = [];
  rows.forEach((r, idx) => {
    const y = topPad + idx * rowHeight;
    const baseW = Math.max(4, Math.round((r.baselineTokens / maxTokens) * maxBarWidth));
    const routedW = Math.max(4, Math.round((r.routedTokens / maxTokens) * maxBarWidth));
    const statusColor = r.passed ? '#22c55e' : '#ef4444';
    const shortId = escapeXml(r.id);

    barLines.push(`
      <g transform="translate(0, ${y})">
        <circle cx="${labelX + 5}" cy="14" r="4" fill="${statusColor}" />
        <text x="${labelX + 18}" y="18" fill="#e2e8f0" font-size="12.5" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace">${shortId}</text>
        <rect x="${barStartX}" y="3" width="${baseW}" height="10" rx="2" fill="#475569" opacity="0.75" />
        <rect x="${barStartX}" y="16" width="${routedW}" height="10" rx="2" fill="#38bdf8" />
        <text x="${barStartX + maxBarWidth + 14}" y="17" fill="#94a3b8" font-size="11.5" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace">${fmt(r.routedTokens)} / ${fmt(r.baselineTokens)} (-${r.savedPct}%)</text>
      </g>`);
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="SkillGate Context Token Benchmark">
  <rect width="${width}" height="${height}" rx="10" fill="#0f172a" />
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="10" fill="none" stroke="#1e293b" />

  <text x="24" y="34" fill="#f8fafc" font-size="17" font-weight="700" font-family="system-ui, -apple-system, Segoe UI, sans-serif">SkillGate Eval: ${summary.totalCapabilities} Capabilities (${summary.totalCases} Test Cases)</text>
  <text x="24" y="56" fill="#94a3b8" font-size="12.5" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace">Recall@3: ${summary.recallAt3Pct}%  |  Negative Rejection: ${summary.negativePassPct}%  |  Avg Saved: ${summary.avgSavedPct}% (${fmt(summary.avgRoutedTokens)} vs ${fmt(summary.baselineTotalTokens)} tok)  |  p95: ${summary.p95LatencyMs} ms</text>

  <g transform="translate(24, 74)">
    <rect x="0" y="0" width="12" height="10" rx="2" fill="#475569" />
    <text x="18" y="9" fill="#94a3b8" font-size="11.5" font-family="system-ui, sans-serif">Naive All-in-Prompt Baseline (${fmt(summary.baselineTotalTokens)} tokens)</text>
    <rect x="330" y="0" width="12" height="10" rx="2" fill="#38bdf8" />
    <text x="348" y="9" fill="#38bdf8" font-size="11.5" font-family="system-ui, sans-serif">SkillGate Progressive Routing (tokens per turn)</text>
  </g>
  ${barLines.join('\n')}
  <text x="24" y="${height - 16}" fill="#64748b" font-size="11" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace">Generated deterministically via \`skillgate eval\` against real local skills, rules, subagents, and MCP descriptors.</text>
</svg>`;
}

export function renderMarkdownReport(summary: EvalSummary): string {
  const lines: string[] = [];
  lines.push(`# SkillGate Benchmark Report`);
  lines.push('');
  lines.push(`Generated: \`${summary.generatedAt}\``);
  lines.push('');
  lines.push(`## Summary`);
  lines.push('');
  lines.push(`| Metric | Value |`);
  lines.push(`| :--- | :--- |`);
  const fmt = (n: number): string => n.toLocaleString('en-US');
  lines.push(`| Indexed capabilities | ${summary.totalCapabilities} |`);
  lines.push(`| Naive baseline footprint | ${fmt(summary.baselineTotalTokens)} tokens (skills: ${summary.baselineBreakdown.skill ?? 0}, rules: ${summary.baselineBreakdown.rule ?? 0}, subagents: ${summary.baselineBreakdown.subagent ?? 0}, mcp: ${summary.baselineBreakdown.mcp ?? 0}) |`);
  lines.push(`| Average SkillGate footprint | ${fmt(summary.avgRoutedTokens)} tokens (-${summary.avgSavedPct}%) |`);
  lines.push(`| Total eval cases | ${summary.totalCases} (${summary.positiveCases} positive, ${summary.negativeCases} negative) |`);
  lines.push(`| Recall@1 | ${summary.recallAt1Pct}% |`);
  lines.push(`| Recall@3 | ${summary.recallAt3Pct}% |`);
  lines.push(`| Negative rejection accuracy | ${summary.negativePassPct}% |`);
  lines.push(`| Overall pass rate | ${summary.overallPassPct}% |`);
  lines.push(`| Routing latency (p50 / p95) | ${summary.p50LatencyMs} ms / ${summary.p95LatencyMs} ms |`);
  lines.push('');
  lines.push(`## All Cases (${summary.totalCases})`);
  lines.push('');
  lines.push(`| Case ID | Category | Expected | Routed Top-3 | Baseline | Routed | Saved | Latency | Pass |`);
  lines.push(`| :--- | :--- | :--- | :--- | ---: | ---: | ---: | ---: | :---: |`);

  for (const o of summary.outcomes) {
    const exp = o.expectedAnyOf.length > 0 ? o.expectedAnyOf.join(' / ') : '(none)';
    const got = o.matched.length > 0 ? o.matched.join(', ') : '(none)';
    lines.push(
      `| \`${o.id}\` | ${o.category} | \`${exp}\` | \`${got}\` | ${o.baselineTokens} | ${o.routedTokens} | -${o.savedPct}% | ${o.latencyMs} ms | ${o.passed ? 'PASS' : 'FAIL'} |`
    );
  }
  lines.push('');
  return lines.join('\n');
}

function escapeXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function loadCasesFile(filePath: string): EvalCase[] {
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as EvalCase[];
}
