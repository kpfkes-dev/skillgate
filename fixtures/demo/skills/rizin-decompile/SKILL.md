---
name: rizin-decompile
description: Inspect disassembly, cross-references (xrefs), call graphs, and Ghidra pseudo-code inside Rizin/Cutter sessions.
---

# rizin-decompile

Inspect disassembly, cross-references (xrefs), call graphs, and Ghidra pseudo-code inside Rizin/Cutter sessions.

## Execution Checklist

1. Run aaa cautiously on large binaries, inspect imports/xrefs to target functions first, and rename recovered structs.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
