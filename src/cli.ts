#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { renderBrutalMarkdown, runBrutalBenchmark, runBrutalGeminiEval } from './brutal-eval.js';
import { loadCasesFile, renderBenchmarkSvg, renderMarkdownReport, runEvalSuite } from './eval.js';
import { runPromptHook } from './hook.js';
import { runGeminiLlmEval } from './llm-eval.js';
import { startMcpServer } from './mcp.js';
import { CapabilityRouter } from './router.js';
import { getDefaultIndexPath, loadIndex, saveIndex, scanCapabilities } from './scanner.js';
import { formatVaultSummary, loadVaultManifest, restoreSkills, vaultSkills } from './vault.js';

function main(): void {
  const args = process.argv.slice(2);
  const cmd = args[0] ?? 'help';

  if (cmd === 'scan') {
    const indexPath = getFlag(args, '--out') ?? getDefaultIndexPath();
    const index = scanCapabilities({ cwd: process.cwd() });
    saveIndex(index, indexPath);

    console.log(`Scanned ${index.roots.length} roots -> ${index.totalEntries} capabilities`);
    console.log(`Index saved: ${indexPath}`);
    console.log(`Baseline startup footprint: ${index.baselineTotalTokens.toLocaleString()} tokens`);
    console.log(`  skills:    ${index.baselineTokensByKind.skill.toLocaleString()} tokens`);
    console.log(`  rules:     ${index.baselineTokensByKind.rule.toLocaleString()} tokens`);
    console.log(`  subagents: ${index.baselineTokensByKind.subagent.toLocaleString()} tokens`);
    console.log(`  mcp:       ${index.baselineTokensByKind.mcp.toLocaleString()} tokens`);
    return;
  }

  if (cmd === 'route') {
    const query = args.slice(1).filter((a) => !a.startsWith('--')).join(' ').trim();
    if (!query) {
      console.error('Usage: skillgate route "<query>"');
      process.exit(1);
    }

    const index = loadIndex() ?? scanCapabilities({ cwd: process.cwd() });
    const router = new CapabilityRouter(index);
    const res = router.route(query);

    console.log(`Query: "${query}" (${res.latencyMs} ms)`);
    console.log(`Tokens: ${res.routedTokens} vs baseline ${res.baselineTokens} (saved ${res.savedTokens} / ${res.savedPct}%)`);
    if (res.matches.length === 0) {
      console.log('Matches: (none - zero extra context injected)');
      return;
    }
    for (const m of res.matches) {
      console.log(`  - [${m.entry.kind}] ${m.entry.name} (score=${m.score}, ${m.reason}, ${m.entry.tokensFull} tok)`);
    }
    return;
  }

  if (cmd === 'mcp') {
    const indexPath = getFlag(args, '--index') ?? getDefaultIndexPath();
    startMcpServer(indexPath);
    return;
  }

  if (cmd === 'hook') {
    void runPromptHook();
    return;
  }

  if (cmd === 'eval') {
    const isDemo = args.includes('--demo');
    const customRoot = getFlag(args, '--root');
    const rescan = !args.includes('--cached');

    let index;
    if (isDemo || customRoot) {
      const targetRoot = customRoot ?? path.resolve(import.meta.dirname, '..', 'fixtures', 'demo');
      index = scanCapabilities({ homeDir: path.join(targetRoot, '__nohome__'), cwd: targetRoot, extraRoots: [targetRoot] });
    } else {
      index = rescan ? scanCapabilities({ cwd: process.cwd() }) : (loadIndex() ?? scanCapabilities({ cwd: process.cwd() }));
      if (rescan) saveIndex(index);
    }

    const casesFile = getFlag(args, '--cases') ?? (isDemo ? path.resolve(import.meta.dirname, '..', 'fixtures', 'demo', 'cases.json') : undefined);
    const cases = casesFile ? loadCasesFile(casesFile) : undefined;
    const summary = runEvalSuite(index, cases);

    const svgOut = getFlag(args, '--svg') ?? path.join(process.cwd(), 'benchmark.svg');
    const mdOut = getFlag(args, '--md') ?? path.join(process.cwd(), 'BENCHMARK.md');
    const jsonOut = getFlag(args, '--json');

    fs.writeFileSync(svgOut, renderBenchmarkSvg(summary), 'utf8');
    fs.writeFileSync(mdOut, renderMarkdownReport(summary), 'utf8');
    if (jsonOut) {
      fs.writeFileSync(jsonOut, JSON.stringify(summary, null, 2), 'utf8');
    }

    console.log(`Eval complete (${summary.totalCapabilities} capabilities, ${summary.totalCases} cases):`);
    console.log(`  Baseline:           ${summary.baselineTotalTokens.toLocaleString()} tokens`);
    console.log(`  Avg Routed:         ${summary.avgRoutedTokens.toLocaleString()} tokens (-${summary.avgSavedPct}%)`);
    console.log(`  Recall@1 / @3:      ${summary.recallAt1Pct}% / ${summary.recallAt3Pct}%`);
    console.log(`  Negative Rejection: ${summary.negativePassPct}%`);
    console.log(`  Overall Pass Rate:  ${summary.overallPassPct}%`);
    console.log(`  Latency p50 / p95:  ${summary.p50LatencyMs} ms / ${summary.p95LatencyMs} ms`);
    console.log(`Wrote: ${svgOut}`);
    console.log(`Wrote: ${mdOut}`);

    const failed = summary.outcomes.filter((o) => !o.passed);
    if (failed.length > 0) {
      console.log('\nFailed cases:');
      for (const f of failed) {
        console.log(`  FAIL ${f.id}: expected [${f.expectedAnyOf.join(', ')}], got [${f.matched.join(', ')}] (topScore=${f.topScore})`);
      }
    }
    return;
  }

  if (cmd === 'eval-llm') {
    const apiKey = process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY;
    if (!apiKey) {
      console.error('Missing GEMINI_API_KEY or GOOGLE_API_KEY environment variable.');
      console.error('Get a free-tier key from Google AI Studio and set $env:GEMINI_API_KEY="..." before running.');
      process.exit(1);
    }

    const isDemo = args.includes('--demo');
    const model = getFlag(args, '--model');
    const limit = Number(getFlag(args, '--limit') ?? '10');
    const mdOut = getFlag(args, '--md') ?? path.join(process.cwd(), 'LLM_BENCHMARK.md');
    const targetRoot = isDemo ? path.resolve(import.meta.dirname, '..', 'fixtures', 'demo') : null;
    const index = targetRoot
      ? scanCapabilities({ homeDir: path.join(targetRoot, '__nohome__'), cwd: targetRoot, extraRoots: [targetRoot] })
      : (loadIndex() ?? scanCapabilities({ cwd: process.cwd() }));
    const casesFile = getFlag(args, '--cases') ?? (isDemo ? path.resolve(import.meta.dirname, '..', 'fixtures', 'demo', 'cases.json') : undefined);
    const customCases = casesFile ? loadCasesFile(casesFile) : undefined;

    void runGeminiLlmEval(index, { apiKey, model, limit, mdOut, cases: customCases })
      .then((rep) => {
        console.log(`Gemini API Eval complete (model: ${rep.model}, cases: ${rep.casesCount}):`);
        console.log(`  Avg promptTokenCount: ${rep.avgBaselinePromptTokens} -> ${rep.avgSkillgatePromptTokens} (-${rep.avgSavedPct}%)`);
        console.log(`  Selection Accuracy:   Baseline ${rep.baselinePassPct}% vs SkillGate ${rep.skillgatePassPct}%`);
        console.log(`Wrote: ${mdOut}`);
      })
      .catch((err) => {
        console.error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      });
    return;
  }

  if (cmd === 'eval-brutal') {
    const withLlm = args.includes('--with-llm');
    const mdOut = getFlag(args, '--md') ?? path.join(process.cwd(), 'BRUTAL_BENCHMARK.md');
    const model = getFlag(args, '--model');
    const report = runBrutalBenchmark({ includeScale: true });

    const finish = (llm?: Awaited<ReturnType<typeof runBrutalGeminiEval>>): void => {
      fs.writeFileSync(mdOut, renderBrutalMarkdown(report, llm), 'utf8');
      console.log(`Brutal Eval complete (${report.corpusSize} capabilities, ${report.baselineTotalTokens.toLocaleString()} startup tok, ${report.totalCases} cases):`);
      console.log(`  Overall Pass Rate:   ${report.overallPassPct}% (${report.totalCases - report.failures.length}/${report.totalCases})`);
      console.log(`  Avg / Max Routed:    ${report.avgRoutedTokens} / ${report.maxRoutedTokens} tok (-${report.avgSavedPct}%)`);
      console.log(`  Latency p50/p95/p99: ${report.p50LatencyMs} / ${report.p95LatencyMs} / ${report.p99LatencyMs} ms`);
      for (const c of report.byCategory) {
        console.log(`  - ${c.category.padEnd(20)} ${c.passed}/${c.total} (${c.passPct}%)`);
      }
      console.log('Scale Curve:');
      for (const s of report.scaleCurve) {
        console.log(`  - N=${String(s.capabilities).padEnd(5)} tok=${String(s.baselineTokens).padEnd(7)} compile=${s.compileMs}ms p95=${s.p95Ms}ms recall=${s.recallPct}% neg=${s.negativePassPct}%`);
      }
      if (report.failures.length > 0) {
        console.log(`\nFailures (${report.failures.length}):`);
        for (const f of report.failures) {
          console.log(`  FAIL ${f.id} [${f.category}]: ${f.reason}`);
        }
      }
      if (llm) {
        console.log(`\nLive Gemini Haystack (${llm.model}, ${llm.casesCount} cases, ~${llm.baselineSystemTokensEst} baseline tok):`);
        console.log(`  Avg promptTokenCount: ${llm.avgBaselineTokens} -> ${llm.avgSkillgateTokens} (-${llm.avgSavedPct}%)`);
        console.log(`  Accuracy: Baseline ${llm.baselinePassPct}% vs SkillGate ${llm.skillgatePassPct}%`);
      }
      console.log(`Wrote: ${mdOut}`);
    };

    if (withLlm) {
      const apiKey = process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY;
      if (!apiKey) {
        console.error('Missing GEMINI_API_KEY or GOOGLE_API_KEY for --with-llm.');
        process.exit(1);
      }
      void runBrutalGeminiEval({ apiKey, model })
        .then((llm) => finish(llm))
        .catch((err) => {
          console.error(err instanceof Error ? err.message : String(err));
          process.exit(1);
        });
    } else {
      finish();
    }
    return;
  }

  if (cmd === 'vault') {
    const dryRun = args.includes('--dry-run');
    const includePlugins = args.includes('--include-plugins');
    const keepRaw = getFlag(args, '--keep');
    const keepNames = keepRaw ? keepRaw.split(',').map((s) => s.trim()).filter(Boolean) : [];
    const res = vaultSkills({ dryRun, includePlugins, keepNames });

    console.log(`${dryRun ? '[dry-run] ' : ''}Vaulted ${res.moved.length} skills (freed ~${res.tokensFreed.toLocaleString()} IDE startup tokens)`);
    console.log(`Skipped: ${res.skipped.length} | Manifest: ${res.manifestPath}`);
    if (dryRun && res.moved.length > 0) {
      console.log('Preview (first 10):');
      for (const m of res.moved.slice(0, 10)) {
        console.log(`  - ${m.name} (${m.source}, ${m.tokensPromptHeader} tok) -> ${m.vaultPath}`);
      }
    }
    return;
  }

  if (cmd === 'restore') {
    const dryRun = args.includes('--dry-run');
    const namesRaw = getFlag(args, '--names');
    const names = namesRaw ? namesRaw.split(',').map((s) => s.trim()).filter(Boolean) : undefined;
    const res = restoreSkills({ dryRun, names });

    console.log(`${dryRun ? '[dry-run] ' : ''}Restored ${res.restored.length} skills (skipped: ${res.skipped.length})`);
    return;
  }

  if (cmd === 'status') {
    const index = loadIndex() ?? scanCapabilities({ cwd: process.cwd() });
    const manifest = loadVaultManifest();
    console.log(formatVaultSummary(index.entries, manifest));
    console.log(`Estimated startup footprint without vaulting: ${index.baselineTotalTokens.toLocaleString()} tokens`);
    return;
  }

  if (cmd === 'snippets') {
    printInstallSnippets();
    return;
  }

  console.log(`skillgate v0.2.1 - Progressive context router, vault & MCP proxy gatekeeper

Commands:
  skillgate scan                 Scan installed skills, rules, subagents, MCP configs
  skillgate status               Show active indexed capabilities vs vaulted skills
  skillgate vault [--dry-run]    Move standalone IDE skills into ~/.skillgate/vault (reversible)
  skillgate restore [--dry-run]  Restore vaulted skills back to original IDE folders
  skillgate route "<query>"      Test routing and token savings for a prompt
  skillgate mcp                  Start MCP stdio server (with lazy external MCP proxy)
  skillgate hook                 Run UserPromptSubmit hook (reads stdin JSON)
  skillgate eval [--demo]        Run benchmark suite and generate SVG + Markdown report
  skillgate eval-brutal          Run 500-skill adversarial stress test (+ scale curve 100->3000)
  skillgate eval-llm [--demo]    Run live Gemini free-tier API token & accuracy eval
  skillgate snippets             Print config snippets for Claude Code, Antigravity, Codex, OpenCode, Pi
`);
}

function getFlag(args: string[], flag: string): string | undefined {
  const idx = args.indexOf(flag);
  if (idx !== -1 && idx + 1 < args.length) return args[idx + 1];
  return undefined;
}

function printInstallSnippets(): void {
  console.log(`# 1. Universal MCP Config (Antigravity, Claude Code, Codex, OpenCode, Pi)
{
  "mcpServers": {
    "skillgate": {
      "command": "npx",
      "args": ["-y", "skillgate-mcp", "mcp"]
    }
  }
}

# 2. Claude Code Hook (~/.claude/settings.json) - faster with global install: npm i -g skillgate-mcp
{
  "hooks": {
    "UserPromptSubmit": [
      {
        "hooks": [
          { "type": "command", "command": "skillgate-mcp hook" }
        ]
      }
    ]
  }
}`);
}

main();
