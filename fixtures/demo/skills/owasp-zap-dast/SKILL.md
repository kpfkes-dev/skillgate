---
name: owasp-zap-dast
description: Dynamic application security testing (DAST) using OWASP ZAP baseline and API scans against staging endpoints in CI/CD.
---

# owasp-zap-dast

Dynamic application security testing (DAST) using OWASP ZAP baseline and API scans against staging endpoints in CI/CD.

## Execution Checklist

1. Run zap-baseline.py -t https://staging.example.com -J zap-report.json and tune passive scan rules.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
