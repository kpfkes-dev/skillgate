---
name: redis-cache-patterns
description: Design Redis cache-aside, distributed locks (with fencing tokens), and sliding-window rate limiters.
---

# redis-cache-patterns

Design Redis cache-aside, distributed locks (with fencing tokens), and sliding-window rate limiters.

## Execution Checklist

1. Always set TTLs, prevent stampedes with singleflight/probabilistic early expiration, and use Lua for atomic multi-key ops.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
