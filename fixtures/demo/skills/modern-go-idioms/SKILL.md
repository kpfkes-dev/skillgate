---
name: modern-go-idioms
description: Apply Go 1.22+ idioms: slices/maps stdlib packages, structured slog logging, context cancellation, and table-driven tests.
---

# modern-go-idioms

Apply Go 1.22+ idioms: slices/maps stdlib packages, structured slog logging, context cancellation, and table-driven tests.

## Execution Checklist

1. Check go.mod version, replace hand-rolled loops with slices.Contains/maps.Clone, and propagate ctx through all I/O.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
