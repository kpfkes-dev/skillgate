---
name: frida-dynamic-hook
description: Inject Frida JS instrumentation scripts to intercept SSL pinning, native API calls, and ObjC/Java method arguments at runtime.
---

# frida-dynamic-hook

Inject Frida JS instrumentation scripts to intercept SSL pinning, native API calls, and ObjC/Java method arguments at runtime.

## Execution Checklist

1. Spawn or attach by PID, hook target symbol via Interceptor.attach, and log arguments without blocking UI threads.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
