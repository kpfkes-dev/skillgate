---
name: rust-async-safety
description: Audit Tokio async Rust code for mutexes held across await points, blocking syscalls on executor threads, and panic-prone unwraps.
---

# rust-async-safety

Audit Tokio async Rust code for mutexes held across await points, blocking syscalls on executor threads, and panic-prone unwraps.

## Execution Checklist

1. Never hold std::sync::MutexGuard across .await; offload CPU/blocking I/O to spawn_blocking and return Result errors.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
