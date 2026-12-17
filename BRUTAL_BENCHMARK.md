# SkillGate Brutal Stress Test Report

Generated: `2026-12-17T23:25:51.885Z` | Corpus: **500 capabilities** (`20,790` startup tokens)

## Summary (No Cherry-Picking)

| Metric | Value |
| :--- | ---: |
| Overall Pass Rate (60 adversarial cases) | **96.7%** (58/60) |
| Baseline Startup Tokens (500 capabilities) | 20,790 |
| Avg Routed Tokens | 623 (-97%) |
| Max Single-Query Routed Tokens | 2,961 |
| Latency p50 / p95 / p99 | 0.97 ms / 5.61 ms / 11.59 ms |

## Breakdown by Attack Category

| Category | Passed | Pass Rate | Avg Routed Tok |
| :--- | ---: | ---: | ---: |
| `semantic-paraphrase` | 8/10 | 80% | 840 |
| `near-duplicate` | 10/10 | 100% | 514 |
| `multi-intent` | 10/10 | 100% | 618 |
| `typo-noise` | 10/10 | 100% | 494 |
| `ru-uk-slang` | 10/10 | 100% | 889 |
| `poisoned-negative` | 10/10 | 100% | 380 |

## Scale Degradation Curve (100 -> 3,000 Capabilities)

| Capabilities | Baseline Tok | Compile | p50 | p95 | p99 | Recall | Neg Rejection | RSS |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 4,013 | 2.68 ms | 0.21 ms | 0.45 ms | 0.67 ms | 90% | 100% | 75.7 MB |
| 500 | 20,790 | 9.22 ms | 0.51 ms | 1.7 ms | 3.67 ms | 96% | 100% | 76.5 MB |
| 1,500 | 62,738 | 25.03 ms | 1.05 ms | 4.74 ms | 22.82 ms | 96% | 100% | 104.4 MB |
| 3,000 | 125,645 | 47.43 ms | 2.54 ms | 11.19 ms | 37.91 ms | 96% | 100% | 158.5 MB |

## All Failures (2)

| Case | Category | Expected | Got | Reason |
| :--- | :--- | :--- | :--- | :--- |
| `sem-docker-fat` | `semantic-paraphrase` | `docker-multistage-slim` | `trivy-container-cve, docker-daemon-mcp` | missed (got: trivy-container-cve, docker-daemon-mcp) |
| `sem-graphql-nplus1` | `semantic-paraphrase` | `graphql-n-plus-one` | `none` | missed (got: none) |

## Live Gemini 500-Capability Haystack Eval (`gemini-3.5-flash-lite`)

| Metric | Baseline (~24k tok Haystack) | SkillGate Routed |
| :--- | ---: | ---: |
| Avg API `promptTokenCount` | 17,780 | 263 (-98.5%) |
| Hard-Case Accuracy (12 cases) | 100% | 91.7% |

| Case | Category | Expected | Baseline Pick | SkillGate Pick | Base Tok | Gate Tok | Saved |
| :--- | :--- | :--- | :--- | :--- | ---: | ---: | ---: |
| `sem-docker-fat` | `semantic-paraphrase` | `docker-multistage-slim` | `docker-multistage-slim` (PASS) | `trivy-container-cve, docker-daemon-mcp` (FAIL) | 17,780 | 459 | -97.4% |
| `sem-giant-bio` | `semantic-paraphrase` | `biomolecular-mmcif-viewer` | `biomolecular-mmcif-viewer` (PASS) | `biomolecular-mmcif-viewer` (PASS) | 17,778 | 356 | -98% |
| `dup-pg-rls` | `near-duplicate` | `pg-rls-policies` | `pg-rls-policies` (PASS) | `pg-rls-policies` (PASS) | 17,782 | 455 | -97.4% |
| `dup-sec-trivy` | `near-duplicate` | `trivy-container-cve` | `trivy-container-cve` (PASS) | `trivy-container-cve` (PASS) | 17,775 | 127 | -99.3% |
| `multi-sec-deploy` | `multi-intent` | `gitleaks-scanner / semgrep-sast-ci / netlify-deploy-preview` | `gitleaks-scanner, semgrep-sast-ci, netlify-deploy-preview` (PASS) | `gitleaks-scanner, semgrep-sast-ci, netlify-deploy-preview` (PASS) | 17,788 | 270 | -98.5% |
| `multi-docker-trivy` | `multi-intent` | `docker-multistage-slim / trivy-container-cve` | `docker-multistage-slim, trivy-container-cve` (PASS) | `docker-multistage-slim, trivy-container-cve` (PASS) | 17,784 | 275 | -98.5% |
| `typo-gitleks` | `typo-noise` | `gitleaks-scanner` | `gitleaks-scanner` (PASS) | `gitleaks-scanner` (PASS) | 17,772 | 137 | -99.2% |
| `typo-netlfy` | `typo-noise` | `netlify-edge-middleware` | `netlify-edge-middleware` (PASS) | `netlify-edge-middleware` (PASS) | 17,779 | 130 | -99.3% |
| `ru-heap-leak` | `ru-uk-slang` | `node-heap-leak-profiler` | `node-heap-leak-profiler` (PASS) | `node-heap-leak-profiler` (PASS) | 17,778 | 303 | -98.3% |
| `ru-token-cost` | `ru-uk-slang` | `llm-token-spend-tracker` | `llm-token-spend-tracker` (PASS) | `llm-token-spend-tracker` (PASS) | 17,780 | 461 | -97.4% |
| `neg-trap-postgres` | `poisoned-negative` | `none` | `none` (PASS) | `none` (PASS) | 17,781 | 93 | -99.5% |
| `neg-trap-docker` | `poisoned-negative` | `none` | `none` (PASS) | `none` (PASS) | 17,780 | 92 | -99.5% |
