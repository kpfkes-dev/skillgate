---
name: session-history-export
description: Decode and export full AI IDE conversation histories from local SQLite stores across compaction boundaries.
---

# session-history-export

Decode and export full AI IDE conversation histories from local SQLite stores across compaction boundaries.

## Execution Checklist

1. Read SQLite databases in read-only mode, stitch compacted turns chronologically, and export clean Markdown.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
