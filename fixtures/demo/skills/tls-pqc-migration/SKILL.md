---
name: tls-pqc-migration
description: Inventory cryptographic primitives and plan hybrid X25519 + ML-KEM post-quantum TLS migration.
---

# tls-pqc-migration

Inventory cryptographic primitives and plan hybrid X25519 + ML-KEM post-quantum TLS migration.

## Execution Checklist

1. Audit OpenSSL/BoringSSL cipher suites and enable hybrid key exchange endpoints first for long-lived data.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
