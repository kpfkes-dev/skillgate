---
name: pcap-traffic-inspect
description: Parse .pcap/.pcapng network captures with tshark to reconstruct HTTP/TLS/DNS flows and anomalous payloads.
---

# pcap-traffic-inspect

Parse .pcap/.pcapng network captures with tshark to reconstruct HTTP/TLS/DNS flows and anomalous payloads.

## Execution Checklist

1. Use tshark -r capture.pcapng -Y filter expressions and follow TCP/TLS streams with keylog files.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
