---
name: sqlite-forensics
description: Inspect WAL journals, freelist pages, and corrupted SQLite databases cleanly in read-only immutable mode.
---

# sqlite-forensics

Inspect WAL journals, freelist pages, and corrupted SQLite databases cleanly in read-only immutable mode.

## Execution Checklist

1. Open with ?immutable=1 or copy DB + -wal/-shm files together before running PRAGMA integrity_check.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
