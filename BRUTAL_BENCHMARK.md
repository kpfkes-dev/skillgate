# SkillGate Brutal Stress Test Report

Generated: `2026-12-17T23:47:03.200Z` | Corpus: **500 capabilities** (`20,790` startup tokens)

## Summary (No Cherry-Picking)

| Metric | Value |
| :--- | ---: |
| Overall Pass Rate (60 adversarial cases) | **96.7%** (58/60) |
| Baseline Startup Tokens (500 capabilities) | 20,790 |
| Avg Routed Tokens | 593 (-97.2%) |
| Max Single-Query Routed Tokens | 2,961 |
| Latency p50 / p95 / p99 | 0.8 ms / 4.27 ms / 11.82 ms |

## Breakdown by Attack Category

| Category | Passed | Pass Rate | Avg Routed Tok |
| :--- | ---: | ---: | ---: |
| `semantic-paraphrase` | 8/10 | 80% | 831 |
| `near-duplicate` | 10/10 | 100% | 507 |
| `multi-intent` | 10/10 | 100% | 618 |
| `typo-noise` | 10/10 | 100% | 475 |
| `noisy-slang` | 10/10 | 100% | 747 |
| `poisoned-negative` | 10/10 | 100% | 380 |

## Scale Degradation Curve (100 -> 3,000 Capabilities)

| Capabilities | Baseline Tok | Compile | p50 | p95 | p99 | Recall | Neg Rejection | RSS |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 4,013 | 3.42 ms | 0.24 ms | 0.63 ms | 0.73 ms | 92% | 100% | 72.9 MB |
| 500 | 20,790 | 8.66 ms | 0.52 ms | 1.82 ms | 2.76 ms | 96% | 100% | 76.8 MB |
| 1,500 | 62,738 | 29.35 ms | 0.75 ms | 3.88 ms | 20.71 ms | 96% | 100% | 102.8 MB |
| 3,000 | 125,645 | 40.86 ms | 1.7 ms | 9.95 ms | 35.07 ms | 96% | 100% | 156 MB |

## All Failures (2)

| Case | Category | Expected | Got | Reason |
| :--- | :--- | :--- | :--- | :--- |
| `sem-docker-fat` | `semantic-paraphrase` | `docker-multistage-slim` | `trivy-container-cve, docker-daemon-mcp` | missed (got: trivy-container-cve, docker-daemon-mcp) |
| `sem-graphql-nplus1` | `semantic-paraphrase` | `graphql-n-plus-one` | `none` | missed (got: none) |

## Live Gemini 500-Capability Haystack Eval (`gemini-3.5-flash-lite`)

| Metric | Baseline (~24k tok Haystack) | SkillGate Routed |
| :--- | ---: | ---: |
| Avg API `promptTokenCount` | 17,779 | 228 (-98.7%) |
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
| `slang-heap-leak` | `noisy-slang` | `node-heap-leak-profiler` | `node-heap-leak-profiler` (PASS) | `node-heap-leak-profiler, k8s-oomkill-triage` (PASS) | 17,774 | 221 | -98.8% |
| `slang-token-cost` | `noisy-slang` | `llm-token-spend-tracker` | `llm-token-spend-tracker` (PASS) | `llm-token-spend-tracker` (PASS) | 17,777 | 126 | -99.3% |
| `neg-trap-postgres` | `poisoned-negative` | `none` | `none` (PASS) | `none` (PASS) | 17,781 | 93 | -99.5% |
| `neg-trap-docker` | `poisoned-negative` | `none` | `none` (PASS) | `none` (PASS) | 17,780 | 92 | -99.5% |
