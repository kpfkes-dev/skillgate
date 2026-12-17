---
name: python-uv-packaging
description: Manage Python environments, pyproject.toml dependencies, ruff linting, and reproducible lockfiles with uv.
---

# python-uv-packaging

Manage Python environments, pyproject.toml dependencies, ruff linting, and reproducible lockfiles with uv.

## Execution Checklist

1. Use uv sync and uv run instead of global pip; pin requires-python and configure ruff in pyproject.toml.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
