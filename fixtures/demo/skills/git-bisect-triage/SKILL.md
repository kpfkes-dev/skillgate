---
name: git-bisect-triage
description: Use git bisect run with an automated reproduction script to pinpoint the exact regression commit.
---

# git-bisect-triage

Use git bisect run with an automated reproduction script to pinpoint the exact regression commit.

## Execution Checklist

1. Write a zero-dependency repro command returning exit 0/1 and run git bisect start HEAD <good-sha>.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
