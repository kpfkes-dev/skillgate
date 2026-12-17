---
name: root-cause-debugger
description: Isolate crashes, stalls, race conditions, IPC hangs, and performance regressions before touching any code. Trigger: debug, race condition, hang, regression.
---

# root-cause-debugger

Isolate crashes, stalls, race conditions, IPC hangs, and performance regressions before touching any code. Trigger: debug, race condition, hang, regression.

## Execution Checklist

1. Reproduce deterministically first, narrow the blast radius via logs/bisect, verify root cause from runtime evidence, then patch minimally.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
