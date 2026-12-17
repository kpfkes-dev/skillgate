---
name: csv-etl-cleaner
description: Clean messy UTF-8/CP1251 CSV exports, normalize dates/currencies, and deduplicate records deterministically.
---

# csv-etl-cleaner

Clean messy UTF-8/CP1251 CSV exports, normalize dates/currencies, and deduplicate records deterministically.

## Execution Checklist

1. Detect BOM and delimiter explicitly, parse decimals safely without float drift, and emit validation row counts.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
