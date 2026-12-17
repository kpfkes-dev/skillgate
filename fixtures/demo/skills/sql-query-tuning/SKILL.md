---
name: sql-query-tuning
description: Analyze EXPLAIN ANALYZE plans, composite B-tree index ordering, N+1 ORM queries, and lock contention in Postgres.
---

# sql-query-tuning

Analyze EXPLAIN ANALYZE plans, composite B-tree index ordering, N+1 ORM queries, and lock contention in Postgres.

## Execution Checklist

1. Inspect sequential scans on large tables, put equality predicates before range columns in composite indexes, and batch N+1 lookups.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
