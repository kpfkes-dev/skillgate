---
name: gitleaks-scanner
description: Run automated secret and credential audits using Gitleaks across git history, working tree, and staged changes before pushing. Trigger when scanning for leaked API keys, tokens, passwords, or .env secrets.
---

# gitleaks-scanner

Run automated secret and credential audits using Gitleaks across git history, working tree, and staged changes before pushing. Trigger when scanning for leaked API keys, tokens, passwords, or .env secrets.

## Execution Checklist

1. Run gitleaks detect --source . --verbose or gitleaks protect --staged --verbose. Inspect JSON report findings and rotate any exposed credentials immediately.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
