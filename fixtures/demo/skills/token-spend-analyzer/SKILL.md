---
name: token-spend-analyzer
description: Track AI coding agent token consumption, cache hit rates, and session costs across local agent logs.
---

# token-spend-analyzer

Track AI coding agent token consumption, cache hit rates, and session costs across local agent logs.

## Execution Checklist

1. Parse session JSONL transcripts locally, break down cached vs uncached input tokens, and flag prompt bloat.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
