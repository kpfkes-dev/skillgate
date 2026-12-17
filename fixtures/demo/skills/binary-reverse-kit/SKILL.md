---
name: binary-reverse-kit
description: Analyze compiled native/managed/Electron binaries, trace functions with Frida/Rizin/GDB, and verify reconstructed logic.
---

# binary-reverse-kit

Analyze compiled native/managed/Electron binaries, trace functions with Frida/Rizin/GDB, and verify reconstructed logic.

## Execution Checklist

1. Start with binary layout & symbols (strings/imports/sections), attach dynamic hooks only for runtime-resolved dispatch.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
