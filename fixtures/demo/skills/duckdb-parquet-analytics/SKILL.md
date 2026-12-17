---
name: duckdb-parquet-analytics
description: Query multi-gigabyte CSV/JSONL/Parquet logs locally with DuckDB SQL window functions and zero ETL setup.
---

# duckdb-parquet-analytics

Query multi-gigabyte CSV/JSONL/Parquet logs locally with DuckDB SQL window functions and zero ETL setup.

## Execution Checklist

1. Use read_parquet/read_json_auto with projection pushdown and export aggregated results cleanly.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
