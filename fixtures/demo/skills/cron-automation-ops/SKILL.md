---
name: cron-automation-ops
description: Design, schedule, and debug recurring automated digests and cron jobs with jitter and failure alerts.
---

# cron-automation-ops

Design, schedule, and debug recurring automated digests and cron jobs with jitter and failure alerts.

## Execution Checklist

1. Avoid exact top-of-hour crons unless required, add idempotency guards, and verify delivery logs.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
