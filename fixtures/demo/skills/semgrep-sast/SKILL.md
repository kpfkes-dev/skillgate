---
name: semgrep-sast
description: Static application security testing (SAST) with Semgrep and CodeQL in CI pipelines, tuning rules and emitting SARIF reports for pull requests.
---

# semgrep-sast

Static application security testing (SAST) with Semgrep and CodeQL in CI pipelines, tuning rules and emitting SARIF reports for pull requests.

## Execution Checklist

1. Execute semgrep scan --config auto --sarif -o semgrep.sarif and fail CI on high-severity findings.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
