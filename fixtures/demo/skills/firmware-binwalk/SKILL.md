---
name: firmware-binwalk
description: Extract embedded filesystems (SquashFS, JFFS2, U-Boot) from IoT firmware images and inspect startup init scripts.
---

# firmware-binwalk

Extract embedded filesystems (SquashFS, JFFS2, U-Boot) from IoT firmware images and inspect startup init scripts.

## Execution Checklist

1. Scan entropy/signatures before extraction and audit /etc/init.d and hardcoded web server credentials.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
