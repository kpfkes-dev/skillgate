---
name: android-tv-debloat
description: Remove ad-heavy launchers, telemetry packages, and manufacturer bloatware from Android TV boxes (Xiaomi, TCL, Shield) via reversible ADB.
---

# android-tv-debloat

Remove ad-heavy launchers, telemetry packages, and manufacturer bloatware from Android TV boxes (Xiaomi, TCL, Shield) via reversible ADB.

## Execution Checklist

1. Connect via adb connect <ip>:5555, disable bloat packages with pm disable-user --user 0 (never irreversible root uninstall), and set clean launcher.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
