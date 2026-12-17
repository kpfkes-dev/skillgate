# skillgate

**Cache-safe progressive context router and MCP/hook gatekeeper for AI coding agents.**

[![CI](https://github.com/kpfkes-dev/skillgate/actions/workflows/ci.yml/badge.svg)](https://github.com/kpfkes-dev/skillgate/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/skillgate-mcp.svg)](https://www.npmjs.com/package/skillgate-mcp)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
[![Node.js](https://img.shields.io/badge/node-%3E%3D20-339933.svg)](https://nodejs.org)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-informational.svg)](./package.json)

`skillgate` lets you keep 100+ skills, rules, subagents, and MCP servers installed without blowing up your system prompt budget or degrading tool selection. It cuts baseline customization overhead by **90%+** in `<1 ms` while keeping the system prompt static so provider KV/prompt caches stay warm.

---

## Why Existing Setups Break

1. **Startup bloat & silent truncation.** Agent IDEs inject all installed skill descriptions, rules, and schemas at session start. Past 40–100 capabilities, metadata alone burns 7,000–25,000+ tokens before the first message and triggers silent truncation.
2. **Naive dynamic rewriting kills prompt caching.** Rewriting the system prompt on every turn invalidates provider prompt caches (`cache_read` drops to zero), multiplying latency and token cost.
3. **Blind lazy-loading drops recall.** Hiding 100 skills behind a generic search tool causes silent recall failures when the model does not know a specialized workflow exists.

## Architecture

```text
  IDE Startup (Antigravity / Codex / Claude Code)
       │
       └─► skillgate vault ──► moves idle skills out of IDE autoload into ~/.skillgate/vault
                               (IDE startup bloat drops to ~0; 100% reversible via `restore`)

  User Prompt
       │
       ├──► Hook Mode (Claude Code / OpenCode: UserPromptSubmit)
       │       └─ <1 ms BM25 + cross-lingual gate ──► injects 0-2 matches into turn context
       │                                              (returns {} on generic coding questions)
       │
       └──► MCP Mode (Antigravity / Codex / Pi / Claude Code)
               ├─ skillgate_route / skillgate_get / skillgate_catalog (skills, rules, subagents)
               └─ skillgate_mcp_tools / skillgate_mcp_call (lazy stdio proxy to external MCPs)
                  (system prompt stays immutable; prompt cache remains intact)
```

## Highlights

- **Zero runtime dependencies**: Pure TypeScript (`node >= 20`), no Python venvs, no local ONNX models, no external API keys required for routing.
- **Reversible Skill Vault (`skillgate vault` / `restore`)**: Moves standalone skills out of IDE auto-load directories into `~/.skillgate/vault` so Antigravity/Codex stop hitting the 20k startup cap while SkillGate keeps indexing and routing them on demand.
- **Lazy Stdio MCP Proxy (`skillgate_mcp_tools` / `skillgate_mcp_call`)**: Spawns external stdio MCP servers only when actually invoked and keeps their tool schemas out of the startup prompt.
- **Multi-IDE discovery**: Indexes `SKILL.md`, `agents/*.md`, `rules/*.md`, `AGENTS.md`, `CLAUDE.md`, and `mcp_config.json`/`.mcp.json` across `~/.claude`, `~/.codex`, `~/.gemini/config`, `~/.agents`, `~/.config/opencode`, `~/.pi`, and project directories.
- **Secret-safe scanner**: Extracts only capability names, descriptions, paths, and transport types; environment variables and auth headers in MCP configs are never read or stored.
- **Negative-query gate**: Generic programming questions (e.g. `Promise.all`, `Mutex vs RwLock`, `LEFT JOIN`, `git rebase`) inject **0** capabilities instead of polluting context with false positives.
- **Cross-lingual routing**: Matches both English technical queries and non-English intent phrases (RU/UK technical stems) without embeddings.

---

## Benchmarks

All numbers below are reproducible from the included 102-capability demo corpus (`85 skills + 8 rules + 5 subagents + 4 MCP descriptors`) in [`fixtures/demo`](./fixtures/demo).

### 1. Live Gemini API Token & Accuracy Eval (`gemini-3.5-flash-lite`)

Measured directly via Google Gemini `generateContent` `usageMetadata.promptTokenCount` across 10 representative tasks (`skillgate eval-llm --demo`):

| Case               | Category    | Expected               | Baseline Pick          | SkillGate Pick         | Baseline Tok | SkillGate Tok |  Saved |
| :----------------- | :---------- | :--------------------- | :--------------------- | :--------------------- | -----------: | ------------: | -----: |
| `exp-gitleaks`     | explicit    | `gitleaks-scanner`     | `gitleaks-scanner`     | `gitleaks-scanner`     |        3,497 |           245 | -93.0% |
| `exp-yagni`        | explicit    | `minimalist-yagni`     | `minimalist-yagni`     | `minimalist-yagni`     |        3,495 |           230 | -93.4% |
| `exp-postgres-mig` | explicit    | `postgres-migrations`  | `postgres-migrations`  | `postgres-migrations`  |        3,494 |           187 | -94.6% |
| `ru-secrets`       | implicit-ru | `gitleaks-scanner`     | `gitleaks-scanner`     | `gitleaks-scanner`     |        3,507 |           322 | -90.8% |
| `ru-tv-debloat`    | implicit-ru | `android-tv-debloat`   | `android-tv-debloat`   | `android-tv-debloat`   |        3,502 |           378 | -89.2% |
| `ru-telegram`      | implicit-ru | `telegram-mtproto`     | `telegram-mtproto`     | `telegram-mtproto`     |        3,501 |           201 | -94.3% |
| `ru-debug`         | implicit-ru | `root-cause-debugger`  | `root-cause-debugger`  | `root-cause-debugger`  |        3,503 |           274 | -92.2% |
| `ru-sourcing`      | implicit-ru | `marketplace-sourcing` | `marketplace-sourcing` | `marketplace-sourcing` |        3,503 |           207 | -94.1% |
| `ru-reverse`       | implicit-ru | `binary-reverse-kit`   | `binary-reverse-kit`   | `binary-reverse-kit`   |        3,502 |           348 | -90.1% |
| `neg-promise-all`  | negative    | `none`                 | `none`                 | `none`                 |        3,501 |            92 | -97.4% |

- **Average API `promptTokenCount`**: `3,501` -> `248` (**-92.9%**)
- **Selection Accuracy**: Baseline `100%` (10/10) vs SkillGate `100%` (10/10)
- Full log: [`LLM_BENCHMARK.md`](./LLM_BENCHMARK.md)

### 2. Full 42-Case Deterministic Router Suite

![SkillGate Context Token Benchmark](./benchmark.svg)

| Metric                                  | Result                                               |
| :-------------------------------------- | :--------------------------------------------------- |
| Indexed capabilities                    | 102 (`85` skills, `8` rules, `5` subagents, `4` MCP) |
| Naive baseline footprint                | 7,013 tokens                                         |
| Average SkillGate footprint             | 591 tokens (**-91.6%**)                              |
| Recall@1 / Recall@3                     | 96.9% / 100.0%                                       |
| Negative rejection (10 generic prompts) | 100.0% (0 false positives)                           |
| Routing latency (p50 / p95)             | 0.35 ms / 1.18 ms                                    |

Full 42-case breakdown: [`BENCHMARK.md`](./BENCHMARK.md).

### 3. Adversarial 500-Capability Stress Test (`skillgate eval-brutal`)

A deliberately hostile benchmark built to break lexical routing (`500` capabilities including `15` Postgres near-duplicates, `15` Security near-duplicates, `5` bloated `6k–10k` token skills capped by `maxTokens`, and `60` hard prompts + scale curve up to `3,000` capabilities / `125,645` startup tokens):

| Category                    | Passed | Pass Rate | Avg Routed Tok | What it tests |
| :-------------------------- | -----: | --------: | -------------: | :------------ |
| `near-duplicate`            |  10/10 |    100.0% |            527 | Picking the exact Postgres/Auth sibling among 15 lookalikes |
| `multi-intent` (ALL hit)    |  10/10 |    100.0% |            619 | Composite prompts requiring 2-3 tools simultaneously |
| `typo-noise`                |  10/10 |    100.0% |            494 | Misspelled queries (`gitleks`, `terafrom`, `netlfy`, `semgrp`) |
| `ru-uk-slang`               |  10/10 |    100.0% |            849 | Messy Russian/Ukrainian phrasing with zero English keywords |
| `poisoned-negative`         |  10/10 |    100.0% |            380 | Buzzword-laden conceptual questions + explicit opt-out traps |
| `semantic-paraphrase`       |   7/10 |     70.0% |            848 | Zero-keyword paraphrases where neither tool nor domain name appears |
| **Total (60 brutal cases)** | **57/60** | **95.0%** | **619 (-97.0%)** | `p50: 0.61 ms` / `p95: 4.09 ms` / `p99: 10.73 ms` (max `2,976` tok) |

**Scale curve (`100` -> `3,000` capabilities):** at `3,000` installed capabilities (`125,645` baseline startup tokens), index compile takes `47.92 ms`, routing `p95` stays `7.74 ms`, recall holds at `92.0%`, and negative rejection remains `100.0%`.

**Live Gemini `gemini-3.5-flash-lite` on the 500-capability haystack (`12` hardest cases, `~23,291` baseline system tokens):**

- **Average API `promptTokenCount`**: `17,780` -> `262` (**-98.5%**)
- **Hard-case accuracy**: Full-haystack baseline `100.0%` (12/12) vs SkillGate `91.7%` (11/12) — the single miss (`sem-docker-fat`) is the exact same zero-keyword lexical boundary documented below.

Full unredacted failure log & tables: [`BRUTAL_BENCHMARK.md`](./BRUTAL_BENCHMARK.md).

---

## Agent Support

| Agent / IDE        | Integration | Mechanism                                                       |
| :----------------- | :---------- | :-------------------------------------------------------------- |
| Claude Code        | Hook + MCP  | `UserPromptSubmit` hook (`additionalContext`) + `skillgate mcp` |
| OpenCode           | Hook + MCP  | Pre-prompt hook + `skillgate mcp`                               |
| Google Antigravity | MCP         | `mcp_config.json` -> `skillgate_route` / `skillgate_get`        |
| OpenAI Codex       | MCP         | `skillgate mcp` stdio server                                    |
| Pi                 | MCP         | `skillgate mcp` stdio server                                    |

---

## Quick Start

```bash
# Scan installed skills, rules, subagents, and MCP servers
npx -y skillgate-mcp scan

# Test routing on a prompt
npx -y skillgate-mcp route "scan git history for leaked keys before push"
```

Or install globally for instant hook startup (`<50 ms`):

```bash
npm install -g skillgate-mcp
skillgate scan

# Preview how many startup tokens will be freed by vaulting idle standalone skills
skillgate vault --dry-run

# Move standalone skills into ~/.skillgate/vault (fully reversible with `skillgate restore`)
skillgate vault --keep ponytail
```

### MCP Server Setup

Add to your IDE's MCP config (`~/.claude.json`, `~/.gemini/config/mcp_config.json`, etc.):

```json
{
  "mcpServers": {
    "skillgate": {
      "command": "npx",
      "args": ["-y", "skillgate-mcp", "mcp"]
    }
  }
}
```

### Claude Code Hook Setup (`~/.claude/settings.json`)

For automatic zero-tool-call injection per user prompt (recommended with global install):

```json
{
  "hooks": {
    "UserPromptSubmit": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "skillgate-mcp hook"
          }
        ]
      }
    ]
  }
}
```

---

## Reproduce Benchmarks

```bash
# 1. Run unit tests
npm test

# 2. Run 42-case deterministic suite on the included 102-capability demo corpus
npm run eval

# 3. Run 500-capability adversarial stress test (+ scale curve up to 3,000 capabilities)
npm run eval:brutal

# 4. Run live Gemini API comparison (uses free-tier flash-lite; requires AI Studio key)
GEMINI_API_KEY=your_key node dist/cli.js eval-brutal --with-llm
```

## Honest Limitations

- **Zero-keyword semantic paraphrases (~70% recall without embeddings)**: Because SkillGate uses deterministic BM25 + Damerau-1 typo recovery + lightweight synonyms with zero ML models, purely implicit symptom descriptions that never mention the domain or tool miss (`sem-docker-fat`: *"container builds take 12 minutes and produce a 1.8 GB image"*, `sem-compose-race`: *"worker accepts traffic before postgres is ready"*, `sem-graphql-nplus1`: *"45 identical child SQL fetches"*). An optional small embedding/LLM reranker fallback is the right trade-off if you need >95% recall on zero-keyword paraphrases.
- **No external network HTTP/SSE proxy yet**: `skillgate_mcp_tools` and `skillgate_mcp_call` lazily spawn local `stdio` MCP servers; remote HTTP/SSE endpoints (`url` / `serverUrl`) still return a clear error.
- **MCP-only hosts**: In environments without pre-prompt hooks (Antigravity, Codex), the agent must choose to invoke `skillgate_route` via its static MCP tool description.

## License

[MIT](./LICENSE)
