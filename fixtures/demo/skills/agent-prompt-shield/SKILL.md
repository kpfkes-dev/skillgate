---
name: agent-prompt-shield
description: Audit AI agent skills, MCP server configs, and tool hooks for hardcoded secrets, command injection, and prompt injection vectors.
---

# agent-prompt-shield

Audit AI agent skills, MCP server configs, and tool hooks for hardcoded secrets, command injection, and prompt injection vectors.

## Execution Checklist

1. Inspect SKILL.md, mcp.json, and hook commands for untrusted input interpolation and over-privileged permissions.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
