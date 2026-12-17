---
name: wasm-module-audit
description: Inspect WebAssembly (.wasm) imports, exports, linear memory layouts, and JS host bridge boundaries.
---

# wasm-module-audit

Inspect WebAssembly (.wasm) imports, exports, linear memory layouts, and JS host bridge boundaries.

## Execution Checklist

1. Run wasm-objdump -x and trace exported functions called across the JS-Wasm boundary.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
