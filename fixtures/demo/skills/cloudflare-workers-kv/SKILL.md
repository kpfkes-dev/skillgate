---
name: cloudflare-workers-kv
description: Build Cloudflare Workers backed by KV, D1, and Durable Objects using Wrangler.
---

# cloudflare-workers-kv

Build Cloudflare Workers backed by KV, D1, and Durable Objects using Wrangler.

## Execution Checklist

1. Bind namespaces in wrangler.toml, keep KV reads eventually consistent, and use Durable Objects for strict coordination.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
