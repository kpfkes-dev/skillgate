# SkillGate Brutal Stress Test Report

Generated: `2026-12-17T23:04:16.661Z` | Corpus: **500 capabilities** (`20,790` startup tokens)

## Summary (No Cherry-Picking)

| Metric | Value |
| :--- | ---: |
| Overall Pass Rate (60 adversarial cases) | **95%** (57/60) |
| Baseline Startup Tokens (500 capabilities) | 20,790 |
| Avg Routed Tokens | 619 (-97%) |
| Max Single-Query Routed Tokens | 2,976 |
| Latency p50 / p95 / p99 | 0.61 ms / 4.09 ms / 10.73 ms |

## Breakdown by Attack Category

| Category | Passed | Pass Rate | Avg Routed Tok |
| :--- | ---: | ---: | ---: |
| `semantic-paraphrase` | 7/10 | 70% | 848 |
| `near-duplicate` | 10/10 | 100% | 527 |
| `multi-intent` | 10/10 | 100% | 619 |
| `typo-noise` | 10/10 | 100% | 494 |
| `ru-uk-slang` | 10/10 | 100% | 849 |
| `poisoned-negative` | 10/10 | 100% | 380 |

## Scale Degradation Curve (100 -> 3,000 Capabilities)

| Capabilities | Baseline Tok | Compile | p50 | p95 | p99 | Recall | Neg Rejection | RSS |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 4,013 | 3.52 ms | 0.15 ms | 0.39 ms | 0.66 ms | 88% | 100% | 80.4 MB |
| 500 | 20,790 | 9.69 ms | 0.34 ms | 1.72 ms | 6.13 ms | 94% | 100% | 87.1 MB |
| 1,500 | 62,738 | 32.01 ms | 0.76 ms | 4.65 ms | 25.6 ms | 92% | 100% | 104.8 MB |
| 3,000 | 125,645 | 47.92 ms | 1.17 ms | 7.74 ms | 32.01 ms | 92% | 100% | 158.7 MB |

## All Failures (3)

| Case | Category | Expected | Got | Reason |
| :--- | :--- | :--- | :--- | :--- |
| `sem-docker-fat` | `semantic-paraphrase` | `docker-multistage-slim` | `trivy-container-cve, docker-daemon-mcp` | missed (got: trivy-container-cve, docker-daemon-mcp) |
| `sem-compose-race` | `semantic-paraphrase` | `docker-compose-healthcheck` | `postgres-readonly-mcp, drizzle-schema-diff, pg-index-advisor` | missed (got: postgres-readonly-mcp, drizzle-schema-diff, pg-index-advisor) |
| `sem-graphql-nplus1` | `semantic-paraphrase` | `graphql-n-plus-one` | `none` | missed (got: none) |

## Live Gemini 500-Capability Haystack Eval (`gemini-3.5-flash-lite`)

| Metric | Baseline (~24k tok Haystack) | SkillGate Routed |
| :--- | ---: | ---: |
| Avg API `promptTokenCount` | 17,780 | 262 (-98.5%) |
| Hard-Case Accuracy (12 cases) | 100% | 91.7% |

| Case | Category | Expected | Baseline Pick | SkillGate Pick | Base Tok | Gate Tok | Saved |
| :--- | :--- | :--- | :--- | :--- | ---: | ---: | ---: |
| `sem-docker-fat` | `semantic-paraphrase` | `docker-multistage-slim` | `docker-multistage-slim` (PASS) | `trivy-container-cve, docker-daemon-mcp` (FAIL) | 17,780 | 459 | -97.4% |
| `sem-giant-bio` | `semantic-paraphrase` | `biomolecular-mmcif-viewer` | `biomolecular-mmcif-viewer` (PASS) | `biomolecular-mmcif-viewer` (PASS) | 17,778 | 356 | -98% |
| `dup-pg-rls` | `near-duplicate` | `pg-rls-policies` | `pg-rls-policies` (PASS) | `pg-rls-policies` (PASS) | 17,782 | 503 | -97.2% |
| `dup-sec-trivy` | `near-duplicate` | `trivy-container-cve` | `trivy-container-cve` (PASS) | `trivy-container-cve` (PASS) | 17,775 | 127 | -99.3% |
| `multi-sec-deploy` | `multi-intent` | `gitleaks-scanner / semgrep-sast-ci / netlify-deploy-preview` | `gitleaks-scanner, semgrep-sast-ci, netlify-deploy-preview` (PASS) | `gitleaks-scanner, semgrep-sast-ci, netlify-deploy-preview` (PASS) | 17,788 | 270 | -98.5% |
| `multi-docker-trivy` | `multi-intent` | `docker-multistage-slim / trivy-container-cve` | `docker-multistage-slim, trivy-container-cve` (PASS) | `docker-multistage-slim, trivy-container-cve` (PASS) | 17,784 | 217 | -98.8% |
| `typo-gitleks` | `typo-noise` | `gitleaks-scanner` | `gitleaks-scanner` (PASS) | `gitleaks-scanner` (PASS) | 17,772 | 137 | -99.2% |
| `typo-netlfy` | `typo-noise` | `netlify-edge-middleware` | `netlify-edge-middleware` (PASS) | `netlify-edge-middleware` (PASS) | 17,779 | 130 | -99.3% |
| `ru-heap-leak` | `ru-uk-slang` | `node-heap-leak-profiler` | `node-heap-leak-profiler` (PASS) | `node-heap-leak-profiler` (PASS) | 17,778 | 303 | -98.3% |
| `ru-token-cost` | `ru-uk-slang` | `llm-token-spend-tracker` | `llm-token-spend-tracker` (PASS) | `llm-token-spend-tracker` (PASS) | 17,780 | 461 | -97.4% |
| `neg-trap-postgres` | `poisoned-negative` | `none` | `none` (PASS) | `none` (PASS) | 17,781 | 93 | -99.5% |
| `neg-trap-docker` | `poisoned-negative` | `none` | `none` (PASS) | `none` (PASS) | 17,780 | 92 | -99.5% |
