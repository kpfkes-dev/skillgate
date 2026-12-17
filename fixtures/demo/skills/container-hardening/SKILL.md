---
name: container-hardening
description: Harden Dockerfiles and Kubernetes pod specs: non-root users, distroless base images, readOnlyRootFilesystem, and dropped Linux capabilities.
---

# container-hardening

Harden Dockerfiles and Kubernetes pod specs: non-root users, distroless base images, readOnlyRootFilesystem, and dropped Linux capabilities.

## Execution Checklist

1. Verify USER nonroot, multi-stage builds, pinned image digests, and drop ALL capabilities in Pod securityContext.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
