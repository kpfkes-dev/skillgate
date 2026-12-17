---
name: edge-deploy
description: Configure continuous Git deployments, preview branches, build contexts, and rollback locks in edge-deploy.toml.
---

# edge-deploy

Configure continuous Git deployments, preview branches, build contexts, and rollback locks in edge-deploy.toml.

## Execution Checklist

1. Check build.command, publish dir, and per-branch context overrides. Lock production deploys during incident triage.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
