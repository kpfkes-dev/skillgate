---
name: android-apk-unpack
description: Decompile Android APKs with JADX/apktool, decode AndroidManifest.xml permissions, and inspect exported components.
---

# android-apk-unpack

Decompile Android APKs with JADX/apktool, decode AndroidManifest.xml permissions, and inspect exported components.

## Execution Checklist

1. Check exported=true activities/receivers, deep links, and network_security_config.xml cleartext rules.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
