---
name: stripe-webhook-billing
description: Implement Stripe Checkout, idempotent webhook signature verification, and subscription state sync.
---

# stripe-webhook-billing

Implement Stripe Checkout, idempotent webhook signature verification, and subscription state sync.

## Execution Checklist

1. Verify Stripe-Signature using raw request body bytes and store processed event.id for idempotency.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
