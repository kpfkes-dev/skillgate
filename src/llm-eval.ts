import fs from 'node:fs';
import { DEFAULT_EVAL_CASES, type EvalCase } from './eval-cases.js';
import { CapabilityRouter } from './router.js';
import type { CapabilityIndex } from './types.js';

export interface LlmEvalRow {
  id: string;
  expected: string[];
  baselinePromptTokens: number;
  skillgatePromptTokens: number;
  savedPromptTokens: number;
  savedPct: number;
  baselineSelectedSkill: string;
  skillgateSelectedSkill: string;
  baselinePass: boolean;
  skillgatePass: boolean;
  baselineLatencyMs: number;
  skillgateLatencyMs: number;
}

export interface LlmEvalReport {
  generatedAt: string;
  model: string;
  casesCount: number;
  avgBaselinePromptTokens: number;
  avgSkillgatePromptTokens: number;
  avgSavedPct: number;
  baselinePassPct: number;
  skillgatePassPct: number;
  rows: LlmEvalRow[];
}

interface GeminiListModelsResponse {
  models?: Array<{
    name: string;
    supportedGenerationMethods?: string[];
  }>;
}

interface GeminiGenerateResponse {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
  }>;
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    totalTokenCount?: number;
  };
  error?: { message?: string; code?: number };
}

export async function pickFreeFlashModel(apiKey: string): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to list Gemini models: HTTP ${res.status} ${await res.text()}`);
  }
  const data = (await res.json()) as GeminiListModelsResponse;
  const available = (data.models ?? [])
    .filter((m) => (m.supportedGenerationMethods ?? []).includes('generateContent'))
    .map((m) => m.name.replace(/^models\//, ''));

  // Prefer active text-only flash-lite / flash models (avoid deprecated 2.x, image, tts, customtools, audio).
  const textFlash = available.filter(
    (n) => /flash/i.test(n) && !/image|audio|tts|customtools|nano|thinking|2\.5|2\.0|1\.5/i.test(n)
  );

  const preferred =
    textFlash.find((n) => n === 'gemini-3.5-flash-lite') ??
    textFlash.find((n) => n === 'gemini-3.1-flash-lite') ??
    textFlash.find((n) => n === 'gemini-flash-lite-latest') ??
    textFlash.find((n) => /flash-lite/i.test(n) && !/preview/i.test(n)) ??
    textFlash.find((n) => !/preview/i.test(n)) ??
    textFlash[0] ??
    available[0];

  if (!preferred) {
    throw new Error('No generateContent-capable Gemini models found for this API key.');
  }
  return preferred;
}

async function callGemini(
  apiKey: string,
  model: string,
  systemInstruction: string,
  userPrompt: string
): Promise<{ text: string; promptTokens: number; latencyMs: number }> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  for (let attempt = 0; attempt < 3; attempt++) {
    const start = performance.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25000);

    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: {
            temperature: 0,
            maxOutputTokens: 120,
          },
        }),
      });

      const latencyMs = Number((performance.now() - start).toFixed(1));
      const json = (await res.json()) as GeminiGenerateResponse;

      if (res.status === 429 && attempt < 2) {
        const match = json.error?.message?.match(/retry in\s+([\d.]+)s/i);
        const waitMs = match ? Math.ceil((Number(match[1]) + 2) * 1000) : 25000 * (attempt + 1);
        await sleep(waitMs);
        continue;
      }

      if (!res.ok || json.error) {
        throw new Error(`Gemini API error (${res.status}): ${json.error?.message ?? JSON.stringify(json)}`);
      }

      const text = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
      const promptTokens = json.usageMetadata?.promptTokenCount ?? 0;
      return { text: text.trim(), promptTokens, latencyMs };
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error('Gemini API rate limit exceeded after retries.');
}

function buildNaiveBaselinePrompt(index: CapabilityIndex): string {
  const lines = index.entries.map((e) => `- ${e.name} [${e.kind}]: ${e.description}`);
  return [
    'You are an AI coding assistant. Below are all installed capabilities (skills, rules, subagents, MCP servers).',
    'For the user request below, reply ONLY with a JSON object: {"selected_capability": "<exact_name_or_none>"}.',
    'Return "none" if the request is a generic coding/CS question that does not need a specialized capability.',
    '',
    ...lines,
  ].join('\n');
}

function extractSelectedName(rawText: string): string {
  const cleaned = rawText.replace(/```json|```/gi, '').trim();
  try {
    const parsed = JSON.parse(cleaned) as { selected_capability?: string };
    if (parsed.selected_capability) return parsed.selected_capability.trim();
  } catch {
    // Fallback regex if model added commentary
    const m = cleaned.match(/"selected_capability"\s*:\s*"([^"]+)"/);
    if (m) return m[1].trim();
  }
  return cleaned.split(/\s+/)[0]?.replace(/[^a-zA-Z0-9_-]/g, '') || 'none';
}

export async function runGeminiLlmEval(
  index: CapabilityIndex,
  options: { apiKey: string; model?: string; limit?: number; delayMs?: number; mdOut?: string; cases?: EvalCase[] }
): Promise<LlmEvalReport> {
  const model = options.model ?? (await pickFreeFlashModel(options.apiKey));
  const router = new CapabilityRouter(index);
  const baselineSystem = buildNaiveBaselinePrompt(index);

  const sourceCases = options.cases ?? DEFAULT_EVAL_CASES;
  const featured = sourceCases.filter((c) => c.featuredInReadme);
  const cases: EvalCase[] = (featured.length > 0 ? featured : sourceCases).slice(0, options.limit ?? 10);
  const delayMs = options.delayMs ?? 4500;

  const rows: LlmEvalRow[] = [];

  for (let i = 0; i < cases.length; i++) {
    const c = cases[i];
    process.stderr.write(`[${i + 1}/${cases.length}] ${c.id}...\n`);
    // 1. Naive all-in-prompt call
    const baseCall = await callGemini(options.apiKey, model, baselineSystem, c.query);
    const baseSelected = extractSelectedName(baseCall.text);

    await sleep(delayMs);

    // 2. SkillGate routed call (static catalog + routed payload)
    const routed = router.route(c.query, { projectFiles: c.projectFiles, maxResults: 2 });
    const routedContext =
      routed.matches.length > 0
        ? routed.matches.map((m) => `### ${m.entry.name} [${m.entry.kind}]\n${m.entry.description}\n\n${m.entry.body.slice(0, 1200)}`).join('\n\n')
        : 'No specialized capability needed; answer directly as a generic coding question.';

    const gateSystem = [
      'You are an AI coding assistant connected to SkillGate.',
      'For the user request below, reply ONLY with a JSON object: {"selected_capability": "<exact_name_or_none>"}.',
      'Return "none" if no specialized capability is provided or needed.',
      '',
      'Active routed context:',
      routedContext,
    ].join('\n');

    const gateCall = await callGemini(options.apiKey, model, gateSystem, c.query);
    const gateSelected = extractSelectedName(gateCall.text);

    await sleep(delayMs);

    const isNegative = c.expectedAnyOf.length === 0;
    const expectedSet = new Set(c.expectedAnyOf.map((s) => s.toLowerCase()));
    const baselinePass = isNegative ? baseSelected.toLowerCase() === 'none' : expectedSet.has(baseSelected.toLowerCase());
    const skillgatePass = isNegative ? gateSelected.toLowerCase() === 'none' : expectedSet.has(gateSelected.toLowerCase());

    const saved = Math.max(0, baseCall.promptTokens - gateCall.promptTokens);
    const savedPct = baseCall.promptTokens > 0 ? Number(((saved / baseCall.promptTokens) * 100).toFixed(1)) : 0;

    rows.push({
      id: c.id,
      expected: c.expectedAnyOf,
      baselinePromptTokens: baseCall.promptTokens,
      skillgatePromptTokens: gateCall.promptTokens,
      savedPromptTokens: saved,
      savedPct,
      baselineSelectedSkill: baseSelected,
      skillgateSelectedSkill: gateSelected,
      baselinePass,
      skillgatePass,
      baselineLatencyMs: baseCall.latencyMs,
      skillgateLatencyMs: gateCall.latencyMs,
    });
  }

  const avgBaselinePromptTokens = Math.round(rows.reduce((a, r) => a + r.baselinePromptTokens, 0) / rows.length);
  const avgSkillgatePromptTokens = Math.round(rows.reduce((a, r) => a + r.skillgatePromptTokens, 0) / rows.length);
  const avgSavedPct = Number(
    (((avgBaselinePromptTokens - avgSkillgatePromptTokens) / Math.max(1, avgBaselinePromptTokens)) * 100).toFixed(1)
  );

  const report: LlmEvalReport = {
    generatedAt: new Date().toISOString(),
    model,
    casesCount: rows.length,
    avgBaselinePromptTokens,
    avgSkillgatePromptTokens,
    avgSavedPct,
    baselinePassPct: Number(((rows.filter((r) => r.baselinePass).length / rows.length) * 100).toFixed(1)),
    skillgatePassPct: Number(((rows.filter((r) => r.skillgatePass).length / rows.length) * 100).toFixed(1)),
    rows,
  };

  if (options.mdOut) {
    fs.writeFileSync(options.mdOut, renderLlmReportMarkdown(report), 'utf8');
  }

  return report;
}

export function renderLlmReportMarkdown(report: LlmEvalReport): string {
  const fmt = (n: number): string => n.toLocaleString('en-US');
  const lines: string[] = [
    `# SkillGate Live Gemini API Eval`,
    '',
    `Model: \`${report.model}\` | Generated: \`${report.generatedAt}\``,
    '',
    `| Metric | Baseline (All-in-Prompt) | SkillGate |`,
    `| :--- | ---: | ---: |`,
    `| Avg API \`promptTokenCount\` | ${fmt(report.avgBaselinePromptTokens)} | ${fmt(report.avgSkillgatePromptTokens)} (-${report.avgSavedPct}%) |`,
    `| Selection accuracy (${report.casesCount} cases) | ${report.baselinePassPct}% | ${report.skillgatePassPct}% |`,
    '',
    `| Case | Expected | Baseline Pick | SkillGate Pick | Baseline Tok | SkillGate Tok | Saved |`,
    `| :--- | :--- | :--- | :--- | ---: | ---: | ---: |`,
  ];

  for (const r of report.rows) {
    const exp = r.expected.length > 0 ? r.expected.join(' / ') : 'none';
    lines.push(
      `| \`${r.id}\` | \`${exp}\` | \`${r.baselineSelectedSkill}\` (${r.baselinePass ? 'PASS' : 'FAIL'}) | \`${r.skillgateSelectedSkill}\` (${r.skillgatePass ? 'PASS' : 'FAIL'}) | ${fmt(r.baselinePromptTokens)} | ${fmt(r.skillgatePromptTokens)} | -${r.savedPct}% |`
    );
  }
  lines.push('');
  return lines.join('\n');
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
