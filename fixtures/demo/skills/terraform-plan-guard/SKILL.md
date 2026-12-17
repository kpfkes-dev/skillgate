---
name: terraform-plan-guard
description: Review Terraform plans for destructive resource replacements, state lock issues, and drift before apply.
---

# terraform-plan-guard

Review Terraform plans for destructive resource replacements, state lock issues, and drift before apply.

## Execution Checklist

1. Run terraform plan -out=tfplan and reject unexpected destroy actions on stateful databases or VPCs.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
