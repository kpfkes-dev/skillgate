---
name: electron-ipc-security
description: Harden Electron apps: contextIsolation, sandboxed renderers, strict preload bridges, and IPC input validation.
---

# electron-ipc-security

Harden Electron apps: contextIsolation, sandboxed renderers, strict preload bridges, and IPC input validation.

## Execution Checklist

1. Ensure nodeIntegration=false, contextIsolation=true, and validate sender frame URLs in every ipcMain.handle.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
