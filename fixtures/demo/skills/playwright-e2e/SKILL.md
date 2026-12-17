---
name: playwright-e2e
description: Write deterministic Playwright browser tests using role locators, network mocks, trace capture, and zero sleep() flakiness.
---

# playwright-e2e

Write deterministic Playwright browser tests using role locators, network mocks, trace capture, and zero sleep() flakiness.

## Execution Checklist

1. Use getByRole/getByTestId with web-first assertions (expect(locator).toBeVisible()) instead of waitForTimeout.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
