---
name: branch-code-review
description: Review branch or PR changes since main along two axes: repo coding standards and original spec compliance.
---

# branch-code-review

Review branch or PR changes since main along two axes: repo coding standards and original spec compliance.

## Execution Checklist

1. Run git diff main...HEAD, inspect boundary error handling, verify test coverage of changed paths, and check spec drift.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
