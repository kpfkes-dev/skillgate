---
name: dns-ssl-diagnostics
description: Troubleshoot DNS propagation, CNAME flattening, CAA records, and ACME TLS certificate renewal failures.
---

# dns-ssl-diagnostics

Troubleshoot DNS propagation, CNAME flattening, CAA records, and ACME TLS certificate renewal failures.

## Execution Checklist

1. Check dig +trace, verify CAA allows letsencrypt.org, and test TLS handshake with openssl s_client.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
