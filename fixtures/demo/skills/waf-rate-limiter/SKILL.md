---
name: waf-rate-limiter
description: Analyze API gateway access logs (Nginx, Kong, AWS API Gateway) to detect IDOR/BOLA abuse, credential stuffing, and rate-limit bypass.
---

# waf-rate-limiter

Analyze API gateway access logs (Nginx, Kong, AWS API Gateway) to detect IDOR/BOLA abuse, credential stuffing, and rate-limit bypass.

## Execution Checklist

1. Parse status 401/403/429 bursts per IP/user_id and emit sliding-window rate-limit rules.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
