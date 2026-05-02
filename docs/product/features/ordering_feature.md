# Ordering

**Maturity**: rough-draft
**Last updated**: 2026-04-01

## Related Features
- [Marketplace](./marketplace_feature.md) — product availability feeds basket
- [Payments](./payment_feature.md) — payment authorization and capture
- [Notifications](./notification_feature.md) — order status notifications

## Specs & Plans
- *None yet*

## Decisions
- *None yet*

## Open Questions
- *None yet*

---

## Requirements

### Basket Rules

- Basket scoped to one store
- Basket does not persist across sessions/devices
- Quantity selectable up to availability

### Order Creation

Checkout basket creates multiple independent orders:

- One order per product
- Quantity stored inside order
- No parent order entity
- Checkout shows aggregated total payment

### Checkout Flow

1. Authorize payment (if online payment)
2. Lock inventory
3. Validate availability
4. Create orders
5. Finalize checkout

If availability fails:

- Cancel payment intent
- Abort checkout

Inventory reduced only when checkout finishes successfully.

### Automatic Completion

At **23:59 store timezone**:

All `BOOKED` orders become `COMPLETED`.

### Manual Completion

Allowed only after pickup start.

Actors:

- Buyer (app button)
- Merchant (dashboard)
- Merchant (order PIN)

PIN generated per order and invalid after use.

Manual completion immediately triggers payment capture.

### Completion Modes (Back Office Configurable)

| Mode | Description |
|------|-------------|
| only_user | Buyer only |
| only_store | Merchant only |
| both | Either |
| no_one | Automatic only |

Manual completion cannot be reversed.

---
