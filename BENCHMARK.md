# SkillGate Benchmark Report

Generated: `2026-12-17T23:44:32.791Z`

## Summary

| Metric | Value |
| :--- | :--- |
| Indexed capabilities | 102 |
| Naive baseline footprint | 7,013 tokens (skills: 6440, rules: 290, subagents: 168, mcp: 115) |
| Average SkillGate footprint | 581 tokens (-91.7%) |
| Total eval cases | 42 (32 positive, 10 negative) |
| Recall@1 | 100% |
| Recall@3 | 100% |
| Negative rejection accuracy | 100% |
| Overall pass rate | 100% |
| Routing latency (p50 / p95) | 0.32 ms / 0.82 ms |

## All Cases (42)

| Case ID | Category | Expected | Routed Top-3 | Baseline | Routed | Saved | Latency | Pass |
| :--- | :--- | :--- | :--- | ---: | ---: | ---: | ---: | :---: |
| `exp-gitleaks` | explicit | `gitleaks-scanner` | `gitleaks-scanner` | 7013 | 639 | -90.9% | 3.64 ms | PASS |
| `exp-yagni` | explicit | `minimalist-yagni` | `minimalist-yagni` | 7013 | 623 | -91.1% | 0.82 ms | PASS |
| `exp-postgres-mig` | explicit | `postgres-migrations` | `postgres-migrations, sql-query-tuning` | 7013 | 787 | -88.8% | 1.03 ms | PASS |
| `exp-semgrep` | explicit | `semgrep-sast` | `semgrep-sast` | 7013 | 583 | -91.7% | 0.43 ms | PASS |
| `exp-zap` | explicit | `owasp-zap-dast` | `owasp-zap-dast` | 7013 | 583 | -91.7% | 0.45 ms | PASS |
| `exp-tdd` | explicit | `strict-tdd` | `strict-tdd` | 7013 | 576 | -91.8% | 0.82 ms | PASS |
| `exp-alphafold` | explicit | `alphafold-structure` | `alphafold-structure, foldseek-3d-search, uniprot-lookup` | 7013 | 996 | -85.8% | 0.6 ms | PASS |
| `exp-svg-diagram` | explicit | `svg-diagram-studio` | `svg-diagram-studio` | 7013 | 583 | -91.7% | 0.32 ms | PASS |
| `exp-playwright` | explicit | `playwright-e2e` | `playwright-e2e` | 7013 | 587 | -91.6% | 0.54 ms | PASS |
| `exp-duckdb` | explicit | `duckdb-parquet-analytics` | `duckdb-parquet-analytics` | 7013 | 573 | -91.8% | 0.45 ms | PASS |
| `imp-secrets` | implicit | `gitleaks-scanner` | `gitleaks-scanner` | 7013 | 639 | -90.9% | 0.74 ms | PASS |
| `imp-tv-debloat` | implicit | `android-tv-debloat` | `android-tv-debloat, android-adb-toolkit` | 7013 | 814 | -88.4% | 0.49 ms | PASS |
| `imp-telegram` | implicit | `telegram-mtproto` | `telegram-mtproto` | 7013 | 576 | -91.8% | 0.33 ms | PASS |
| `imp-debug` | implicit | `root-cause-debugger / root-cause-investigator` | `root-cause-debugger, root-cause-investigator` | 7013 | 690 | -90.2% | 0.65 ms | PASS |
| `imp-sourcing` | implicit | `marketplace-sourcing` | `marketplace-sourcing` | 7013 | 589 | -91.6% | 0.53 ms | PASS |
| `imp-reverse` | implicit | `binary-reverse-kit / frida-dynamic-hook` | `binary-reverse-kit, rizin-decompile, frida-dynamic-hook` | 7013 | 1009 | -85.6% | 0.3 ms | PASS |
| `imp-email` | implicit | `imap-email-triage` | `imap-email-triage` | 7013 | 577 | -91.8% | 0.19 ms | PASS |
| `imp-youtube` | implicit | `youtube-transcript` | `youtube-transcript` | 7013 | 588 | -91.6% | 0.16 ms | PASS |
| `imp-animation` | implicit | `motion-analyzer` | `motion-analyzer` | 7013 | 600 | -91.4% | 0.33 ms | PASS |
| `imp-voiceover` | implicit | `voiceover-tts` | `voiceover-tts` | 7013 | 572 | -91.8% | 0.19 ms | PASS |
| `imp-protein-msa` | implicit | `protein-msa-align` | `protein-msa-align` | 7013 | 584 | -91.7% | 0.24 ms | PASS |
| `imp-cost` | implicit | `token-spend-analyzer` | `token-spend-analyzer` | 7013 | 577 | -91.8% | 0.22 ms | PASS |
| `imp-history` | implicit | `session-history-export` | `session-history-export` | 7013 | 573 | -91.8% | 0.17 ms | PASS |
| `imp-prices` | implicit | `price-matrix-scraper` | `price-matrix-scraper` | 7013 | 584 | -91.7% | 0.16 ms | PASS |
| `dis-prompt-shield` | disambiguation | `agent-prompt-shield` | `agent-prompt-shield, token-spend-analyzer` | 7013 | 793 | -88.7% | 0.36 ms | PASS |
| `dis-edge-vs-cron` | disambiguation | `edge-middleware` | `edge-middleware` | 7013 | 582 | -91.7% | 0.26 ms | PASS |
| `dis-blob-vs-postgres` | disambiguation | `object-blob-store` | `object-blob-store` | 7013 | 586 | -91.6% | 0.18 ms | PASS |
| `dis-foldseek-vs-pymol` | disambiguation | `foldseek-3d-search` | `foldseek-3d-search, alphafold-structure` | 7013 | 800 | -88.6% | 0.46 ms | PASS |
| `dis-pymol-render` | disambiguation | `pymol-molecular-render` | `pymol-molecular-render` | 7013 | 601 | -91.4% | 0.3 ms | PASS |
| `dis-local-ocr-vs-yt` | disambiguation | `local-video-ocr` | `local-video-ocr` | 7013 | 593 | -91.5% | 0.48 ms | PASS |
| `dis-branch-review` | disambiguation | `branch-code-review` | `branch-code-review` | 7013 | 574 | -91.8% | 0.22 ms | PASS |
| `dis-k8s-oom` | disambiguation | `k8s-rollout-debug` | `k8s-rollout-debug` | 7013 | 568 | -91.9% | 0.32 ms | PASS |
| `neg-promise-all` | negative | `(none)` | `(none)` | 7013 | 380 | -94.6% | 0.44 ms | PASS |
| `neg-rust-mutex` | negative | `(none)` | `(none)` | 7013 | 380 | -94.6% | 0.19 ms | PASS |
| `neg-sql-join` | negative | `(none)` | `(none)` | 7013 | 380 | -94.6% | 0.22 ms | PASS |
| `neg-git-rebase` | negative | `(none)` | `(none)` | 7013 | 380 | -94.6% | 0.12 ms | PASS |
| `neg-css-grid` | negative | `(none)` | `(none)` | 7013 | 380 | -94.6% | 0.28 ms | PASS |
| `neg-python-dict` | negative | `(none)` | `(none)` | 7013 | 380 | -94.6% | 0.16 ms | PASS |
| `neg-http-status` | negative | `(none)` | `(none)` | 7013 | 380 | -94.6% | 0.07 ms | PASS |
| `neg-regex-date` | negative | `(none)` | `(none)` | 7013 | 380 | -94.6% | 0.29 ms | PASS |
| `neg-docker-port` | negative | `(none)` | `(none)` | 7013 | 380 | -94.6% | 0.25 ms | PASS |
| `neg-ts-generic` | negative | `(none)` | `(none)` | 7013 | 380 | -94.6% | 0.18 ms | PASS |
