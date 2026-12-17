---
name: github-actions-cache
description: Optimize slow GitHub Actions workflows with dependency caching, matrix sharding, and concurrency cancellation.
---

# github-actions-cache

Optimize slow GitHub Actions workflows with dependency caching, matrix sharding, and concurrency cancellation.

## Execution Checklist

1. Add concurrency group cancel-in-progress on PRs and cache package manager stores keyed on lockfile hash.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
