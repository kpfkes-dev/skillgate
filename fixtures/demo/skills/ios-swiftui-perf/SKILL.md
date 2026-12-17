---
name: ios-swiftui-perf
description: Profile SwiftUI view invalidations, Instruments Time Profiler hotspots, and retain cycles in iOS apps.
---

# ios-swiftui-perf

Profile SwiftUI view invalidations, Instruments Time Profiler hotspots, and retain cycles in iOS apps.

## Execution Checklist

1. Use Self._printChanges() to spot excessive view body recomputations and weak self inside escaping closures.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
