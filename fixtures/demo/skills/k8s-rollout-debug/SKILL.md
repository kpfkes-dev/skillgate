---
name: k8s-rollout-debug
description: Diagnose CrashLoopBackOff, ImagePullBackOff, OOMKilled pods, and failing readiness probes in Kubernetes.
---

# k8s-rollout-debug

Diagnose CrashLoopBackOff, ImagePullBackOff, OOMKilled pods, and failing readiness probes in Kubernetes.

## Execution Checklist

1. Inspect kubectl describe pod, previous container logs (--previous), and memory limits vs RSS usage.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
