---
name: serverless-cron
description: Author scheduled serverless functions and long-running background workers with idempotency keys and dead-letter retries.
---

# serverless-cron

Author scheduled serverless functions and long-running background workers with idempotency keys and dead-letter retries.

## Execution Checklist

1. Separate fast webhook ingestion (202 Accepted) from background worker queues; enforce per-job timeouts.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
