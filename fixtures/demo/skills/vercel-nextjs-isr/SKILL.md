---
name: vercel-nextjs-isr
description: Configure Next.js App Router ISR revalidation tags, streaming SSR, and Edge vs Node runtime boundaries.
---

# vercel-nextjs-isr

Configure Next.js App Router ISR revalidation tags, streaming SSR, and Edge vs Node runtime boundaries.

## Execution Checklist

1. Mark database-heavy routes runtime=nodejs and call revalidateTag() inside server actions after mutations.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
