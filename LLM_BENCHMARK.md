# SkillGate Live Gemini API Eval

Model: `gemini-3.5-flash-lite` | Generated: `2026-12-17T23:46:47.472Z`

| Metric | Baseline (All-in-Prompt) | SkillGate |
| :--- | ---: | ---: |
| Avg API `promptTokenCount` | 3,497 | 252 (-92.8%) |
| Selection accuracy (10 cases) | 100% | 100% |

| Case | Expected | Baseline Pick | SkillGate Pick | Baseline Tok | SkillGate Tok | Saved |
| :--- | :--- | :--- | :--- | ---: | ---: | ---: |
| `exp-gitleaks` | `gitleaks-scanner` | `gitleaks-scanner` (PASS) | `gitleaks-scanner` (PASS) | 3,497 | 245 | -93% |
| `exp-yagni` | `minimalist-yagni` | `minimalist-yagni` (PASS) | `minimalist-yagni` (PASS) | 3,495 | 230 | -93.4% |
| `exp-postgres-mig` | `postgres-migrations` | `postgres-migrations` (PASS) | `postgres-migrations` (PASS) | 3,494 | 327 | -90.6% |
| `imp-secrets` | `gitleaks-scanner` | `gitleaks-scanner` (PASS) | `gitleaks-scanner` (PASS) | 3,501 | 249 | -92.9% |
| `imp-tv-debloat` | `android-tv-debloat` | `android-tv-debloat` (PASS) | `android-tv-debloat` (PASS) | 3,503 | 379 | -89.2% |
| `imp-telegram` | `telegram-mtproto` | `telegram-mtproto` (PASS) | `telegram-mtproto` (PASS) | 3,497 | 197 | -94.4% |
| `imp-debug` | `root-cause-debugger / root-cause-investigator` | `root-cause-debugger` (PASS) | `root-cause-debugger` (PASS) | 3,496 | 267 | -92.4% |
| `imp-sourcing` | `marketplace-sourcing` | `marketplace-sourcing` (PASS) | `marketplace-sourcing` (PASS) | 3,494 | 198 | -94.3% |
| `imp-reverse` | `binary-reverse-kit / frida-dynamic-hook` | `binary-reverse-kit` (PASS) | `binary-reverse-kit` (PASS) | 3,494 | 340 | -90.3% |
| `neg-promise-all` | `none` | `none` (PASS) | `none` (PASS) | 3,498 | 89 | -97.5% |
