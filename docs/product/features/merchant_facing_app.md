# Merchant-Facing App

**Maturity**: rough-draft
**Last updated**: 2026-04-01
**Platforms**: Web portal (desktop web)

## Referenced Features
- [Authentication](./auth_feature.md)
- [Authorization](./authorization_feature.md)
- [Marketplace](./marketplace_feature.md)
- [Ordering](./ordering_feature.md)
- [Payments](./payment_feature.md)
- [Ratings](./ratings_feature.md)
- [Notifications](./notification_feature.md)

## Specs & Plans
- *None yet*

## Decisions
- *None yet*

## Open Questions
- *None yet*

---

## User Flows

### Merchant Onboarding

- Merchant self-registration
- Back Office manually activates merchant
- Merchants may sell before billing setup
- Payouts blocked until billing provided
- Back Office may deactivate merchants anytime

### Account Management

- Manage merchant account details
- Manage billing information

### Store Management

- Create and manage stores
- Configure store address and operating hours
- Set store currency

### Product Management

- Create and manage products
- Set shelf price and discount (minimum 40%)
- Configure availability schedules (day, pickup start/end hours, daily quantity)
- Set environmental metrics per product
- See [Marketplace](./marketplace_feature.md) for product model and availability rules

### Order Management

- View and manage orders
- Complete orders via dashboard or PIN (if allowed by completion mode)
- See [Ordering](./ordering_feature.md) for completion modes and PIN rules
- Cancel orders (see [Payments](./payment_feature.md) for store cancellation rules)

### Store Manager Management

- Assign store managers to stores (Merchant Admin only)
- Remove store manager access
- See [Authorization](./authorization_feature.md) for role capabilities

### Reports

- View order reports
- View sales data

### Reviews

- Reply to approved reviews
- See [Ratings](./ratings_feature.md) for moderation and reply rules

## Platform Requirements

- Desktop web portal
- Not designed for mobile use

---
