# SkillGate Benchmark Report

Generated: `2026-12-17T22:44:19.853Z`

## Summary

| Metric | Value |
| :--- | :--- |
| Indexed capabilities | 102 |
| Naive baseline footprint | 7,013 tokens (skills: 6440, rules: 290, subagents: 168, mcp: 115) |
| Average SkillGate footprint | 572 tokens (-91.8%) |
| Total eval cases | 42 (32 positive, 10 negative) |
| Recall@1 | 96.9% |
| Recall@3 | 100% |
| Negative rejection accuracy | 100% |
| Overall pass rate | 100% |
| Routing latency (p50 / p95) | 0.27 ms / 0.59 ms |

## All Cases (42)

| Case ID | Category | Expected | Routed Top-3 | Baseline | Routed | Saved | Latency | Pass |
| :--- | :--- | :--- | :--- | ---: | ---: | ---: | ---: | :---: |
| `exp-gitleaks` | explicit | `gitleaks-scanner` | `gitleaks-scanner` | 7013 | 639 | -90.9% | 3.33 ms | PASS |
| `exp-yagni` | explicit | `minimalist-yagni` | `minimalist-yagni` | 7013 | 623 | -91.1% | 0.37 ms | PASS |
| `exp-postgres-mig` | explicit | `postgres-migrations` | `postgres-migrations` | 7013 | 575 | -91.8% | 0.41 ms | PASS |
| `exp-semgrep` | explicit | `semgrep-sast` | `semgrep-sast` | 7013 | 583 | -91.7% | 0.27 ms | PASS |
| `exp-zap` | explicit | `owasp-zap-dast` | `owasp-zap-dast` | 7013 | 583 | -91.7% | 0.33 ms | PASS |
| `exp-tdd` | explicit | `strict-tdd` | `strict-tdd` | 7013 | 576 | -91.8% | 0.74 ms | PASS |
| `exp-alphafold` | explicit | `alphafold-structure` | `alphafold-structure` | 7013 | 591 | -91.6% | 0.4 ms | PASS |
| `exp-svg-diagram` | explicit | `svg-diagram-studio` | `svg-diagram-studio` | 7013 | 583 | -91.7% | 0.25 ms | PASS |
| `exp-playwright` | explicit | `playwright-e2e` | `playwright-e2e` | 7013 | 587 | -91.6% | 0.19 ms | PASS |
| `exp-duckdb` | explicit | `duckdb-parquet-analytics` | `duckdb-parquet-analytics` | 7013 | 573 | -91.8% | 0.34 ms | PASS |
| `ru-secrets` | implicit-ru | `gitleaks-scanner` | `gitleaks-scanner, 02-security-hygiene` | 7013 | 673 | -90.4% | 0.59 ms | PASS |
| `ru-tv-debloat` | implicit-ru | `android-tv-debloat` | `android-tv-debloat, android-adb-toolkit` | 7013 | 814 | -88.4% | 0.4 ms | PASS |
| `ru-telegram` | implicit-ru | `telegram-mtproto` | `telegram-mtproto` | 7013 | 576 | -91.8% | 0.35 ms | PASS |
| `ru-debug` | implicit-ru | `root-cause-debugger / root-cause-investigator` | `root-cause-debugger, root-cause-investigator` | 7013 | 690 | -90.2% | 0.47 ms | PASS |
| `ru-sourcing` | implicit-ru | `marketplace-sourcing` | `marketplace-sourcing` | 7013 | 589 | -91.6% | 0.45 ms | PASS |
| `ru-reverse` | implicit-ru | `binary-reverse-kit / frida-dynamic-hook` | `binary-reverse-kit, rizin-decompile` | 7013 | 800 | -88.6% | 0.33 ms | PASS |
| `ru-email` | implicit-ru | `imap-email-triage` | `imap-email-triage` | 7013 | 577 | -91.8% | 0.17 ms | PASS |
| `ru-youtube` | implicit-ru | `youtube-transcript` | `youtube-transcript` | 7013 | 588 | -91.6% | 0.31 ms | PASS |
| `ru-animation` | implicit-ru | `motion-analyzer` | `motion-analyzer` | 7013 | 600 | -91.4% | 0.41 ms | PASS |
| `ru-voiceover` | implicit-ru | `voiceover-tts` | `short-video-storyboard, voiceover-tts` | 7013 | 775 | -88.9% | 0.22 ms | PASS |
| `ru-protein-msa` | implicit-ru | `protein-msa-align` | `protein-msa-align, ncbi-sequence-fetch, alphafold-structure` | 7013 | 998 | -85.8% | 0.41 ms | PASS |
| `ru-cost` | implicit-ru | `token-spend-analyzer` | `token-spend-analyzer` | 7013 | 577 | -91.8% | 0.2 ms | PASS |
| `ru-history` | implicit-ru | `session-history-export` | `session-history-export` | 7013 | 573 | -91.8% | 0.27 ms | PASS |
| `ru-prices` | implicit-ru | `price-matrix-scraper` | `price-matrix-scraper` | 7013 | 584 | -91.7% | 0.19 ms | PASS |
| `dis-prompt-shield` | disambiguation | `agent-prompt-shield` | `agent-prompt-shield` | 7013 | 596 | -91.5% | 0.39 ms | PASS |
| `dis-edge-vs-cron` | disambiguation | `edge-middleware` | `edge-middleware` | 7013 | 582 | -91.7% | 0.13 ms | PASS |
| `dis-blob-vs-postgres` | disambiguation | `object-blob-store` | `object-blob-store` | 7013 | 586 | -91.6% | 0.18 ms | PASS |
| `dis-foldseek-vs-pymol` | disambiguation | `foldseek-3d-search` | `foldseek-3d-search, alphafold-structure` | 7013 | 800 | -88.6% | 0.22 ms | PASS |
| `dis-pymol-render` | disambiguation | `pymol-molecular-render` | `pymol-molecular-render` | 7013 | 601 | -91.4% | 0.18 ms | PASS |
| `dis-local-ocr-vs-yt` | disambiguation | `local-video-ocr` | `local-video-ocr` | 7013 | 593 | -91.5% | 0.35 ms | PASS |
| `dis-branch-review` | disambiguation | `branch-code-review` | `branch-code-review` | 7013 | 574 | -91.8% | 0.16 ms | PASS |
| `dis-k8s-oom` | disambiguation | `k8s-rollout-debug` | `k8s-rollout-debug` | 7013 | 568 | -91.9% | 0.22 ms | PASS |
| `neg-promise-all` | negative | `(none)` | `(none)` | 7013 | 380 | -94.6% | 0.21 ms | PASS |
| `neg-rust-mutex` | negative | `(none)` | `(none)` | 7013 | 380 | -94.6% | 0.07 ms | PASS |
| `neg-sql-join` | negative | `(none)` | `(none)` | 7013 | 380 | -94.6% | 0.15 ms | PASS |
| `neg-git-rebase` | negative | `(none)` | `(none)` | 7013 | 380 | -94.6% | 0.07 ms | PASS |
| `neg-css-grid` | negative | `(none)` | `(none)` | 7013 | 380 | -94.6% | 0.1 ms | PASS |
| `neg-python-dict` | negative | `(none)` | `(none)` | 7013 | 380 | -94.6% | 0.08 ms | PASS |
| `neg-http-status` | negative | `(none)` | `(none)` | 7013 | 380 | -94.6% | 0.1 ms | PASS |
| `neg-regex-date` | negative | `(none)` | `(none)` | 7013 | 380 | -94.6% | 0.11 ms | PASS |
| `neg-docker-port` | negative | `(none)` | `(none)` | 7013 | 380 | -94.6% | 0.28 ms | PASS |
| `neg-ts-generic` | negative | `(none)` | `(none)` | 7013 | 380 | -94.6% | 0.21 ms | PASS |
