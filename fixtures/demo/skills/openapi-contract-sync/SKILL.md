---
name: openapi-contract-sync
description: Validate REST endpoints and TypeScript/Go client SDKs against OpenAPI 3.1 schemas to prevent breaking changes.
---

# openapi-contract-sync

Validate REST endpoints and TypeScript/Go client SDKs against OpenAPI 3.1 schemas to prevent breaking changes.

## Execution Checklist

1. Diff openapi.yaml against main and run schema-driven contract tests in CI.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
