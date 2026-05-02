# Payments

**Maturity**: rough-draft
**Last updated**: 2026-04-01

## Related Features
- [Ordering](./ordering_feature.md) — checkout triggers payments
- [Marketplace](./marketplace_feature.md) — pricing model

## Specs & Plans
- *None yet*

## Decisions
- *None yet*

## Open Questions
- *None yet*

---

## Requirements

### Payment Processing

All online payments processed through **Stripe**.

| Method | Saveable |
|--------|----------|
| Card | Yes |
| Apple Pay | No |
| Google Pay | No |
| Edenred card | No |
| At-store payment | N/A |

Edenred processed as Stripe card with metadata flag.

### Payment Capture

| Event | Behavior |
|-------|----------|
| Manual completion | Immediate capture |
| End-of-day | Capture remaining authorizations |

### Buyer Cancellation

| Condition | Refund |
|-----------|--------|
| >= 2h before pickup start | Full refund |
| <= 5 min after order | Full refund |
| Otherwise | No refund |

### Store Cancellation

If >= 30 min before pickup start:

- Buyer refunded
- Buyer receives voucher (max 10 EUR)
- Store billed for voucher value

### At-Store Payment

- Inventory reserved at checkout finish
- Orders auto-complete even if not picked up
- No "no-show" state

### Refund Rules

- Partial refunds supported
- Full refunds cancel payment intent
- Voucher restored automatically on cancellation

### Vouchers & Promotions

#### Capabilities

- Fixed or percentage discount
- One-time or reusable
- Start/end dates
- Buyer-specific
- Store/merchant restrictions
- Currency restrictions
- Store-paid or platform-paid

#### Rules

- One voucher per order
- Currency mismatch blocks checkout
- Applied after mandatory discount
- Redeemed at checkout finish
- Voucher restored if order cancelled

#### Stripe Edge Cases

- Total = 0: no Stripe call
- 0 < total < 1 EUR: checkout blocked

---
