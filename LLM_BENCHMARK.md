# SkillGate Live Gemini API Eval

Model: `gemini-3.5-flash-lite` | Generated: `2026-12-17T22:09:46.506Z`

| Metric | Baseline (All-in-Prompt) | SkillGate |
| :--- | ---: | ---: |
| Avg API `promptTokenCount` | 3,501 | 248 (-92.9%) |
| Selection accuracy (10 cases) | 100% | 100% |

| Case | Expected | Baseline Pick | SkillGate Pick | Baseline Tok | SkillGate Tok | Saved |
| :--- | :--- | :--- | :--- | ---: | ---: | ---: |
| `exp-gitleaks` | `gitleaks-scanner` | `gitleaks-scanner` (PASS) | `gitleaks-scanner` (PASS) | 3,497 | 245 | -93% |
| `exp-yagni` | `minimalist-yagni` | `minimalist-yagni` (PASS) | `minimalist-yagni` (PASS) | 3,495 | 230 | -93.4% |
| `exp-postgres-mig` | `postgres-migrations` | `postgres-migrations` (PASS) | `postgres-migrations` (PASS) | 3,494 | 187 | -94.6% |
| `ru-secrets` | `gitleaks-scanner` | `gitleaks-scanner` (PASS) | `gitleaks-scanner` (PASS) | 3,507 | 322 | -90.8% |
| `ru-tv-debloat` | `android-tv-debloat` | `android-tv-debloat` (PASS) | `android-tv-debloat` (PASS) | 3,502 | 378 | -89.2% |
| `ru-telegram` | `telegram-mtproto` | `telegram-mtproto` (PASS) | `telegram-mtproto` (PASS) | 3,501 | 201 | -94.3% |
| `ru-debug` | `root-cause-debugger / root-cause-investigator` | `root-cause-debugger` (PASS) | `root-cause-debugger` (PASS) | 3,503 | 274 | -92.2% |
| `ru-sourcing` | `marketplace-sourcing` | `marketplace-sourcing` (PASS) | `marketplace-sourcing` (PASS) | 3,503 | 207 | -94.1% |
| `ru-reverse` | `binary-reverse-kit / frida-dynamic-hook` | `binary-reverse-kit` (PASS) | `binary-reverse-kit` (PASS) | 3,502 | 348 | -90.1% |
| `neg-promise-all` | `none` | `none` (PASS) | `none` (PASS) | 3,501 | 92 | -97.4% |
