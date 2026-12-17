---
name: edge-middleware
description: Write low-latency Deno/V8 edge middleware for geolocation routing, A/B splits, cookie auth gates, and HTML rewriting.
---

# edge-middleware

Write low-latency Deno/V8 edge middleware for geolocation routing, A/B splits, cookie auth gates, and HTML rewriting.

## Execution Checklist

1. Keep edge handlers stateless, avoid heavy Node polyfills, and set Vary headers when personalizing responses.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
