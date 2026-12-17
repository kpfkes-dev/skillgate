---
name: compose-preview-check
description: Render Jetpack Compose @Preview composables across light/dark themes and font scales to catch clipping and layout bugs.
---

# compose-preview-check

Render Jetpack Compose @Preview composables across light/dark themes and font scales to catch clipping and layout bugs.

## Execution Checklist

1. Inspect rendered previews at 1.0x and 1.5x font scale, check window insets, and verify state hoisting.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
