---
name: postgres-migrations
description: Manage Postgres schema migrations, Drizzle ORM wiring, connection pooling, and preview database branches.
---

# postgres-migrations

Manage Postgres schema migrations, Drizzle ORM wiring, connection pooling, and preview database branches.

## Execution Checklist

1. Place sequential SQL files in db/migrations/, run migrate status before apply, and never edit applied migration checksums.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
