---
name: cloud-iam-drift
description: Detect over-privileged IAM roles, wildcard resource policies, and anomalous S3/GCS bulk GetObject downloads.
---

# cloud-iam-drift

Detect over-privileged IAM roles, wildcard resource policies, and anomalous S3/GCS bulk GetObject downloads.

## Execution Checklist

1. Query CloudTrail Data Events for off-hours GetObject spikes from new ASNs and restrict IAM policies to least privilege.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
