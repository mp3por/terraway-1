# Authorization

**Maturity**: rough-draft
**Last updated**: 2026-04-01

## Related Features
- [Authentication](./auth_feature.md) — identity management
- [Merchant-Facing App](./merchant_facing_app.md) — merchant role UX
- [Back Office App](./backoffice_facing_app.md) — back office role UX

## Specs & Plans
- *None yet*

## Decisions
- *None yet*

## Open Questions
- *None yet*

---

## Requirements

### Role Hierarchy

The system has six roles organized into three audiences: buyers, merchants, and back office.

### Buyer

- Browse marketplace anonymously
- Search, filter, and sort stores
- View stores and products
- Add products to basket
- Create orders and pay
- Cancel orders
- Favorite stores and products
- Receive notifications
- Leave and edit reviews
- View environmental impact and loyalty stats
- Manually complete orders (if allowed)
- Delete account (GDPR)

### Merchant Admin

- Manage merchant account
- Manage billing information
- Create/manage stores
- Create/manage products
- View reports and orders
- Manage store managers
- Complete orders (if allowed)

### Merchant Store Manager

- Manage assigned stores
- Manage products
- Update availability schedules
- Adjust daily quantities and pickup hours
- View and manage orders
- Complete orders via dashboard or PIN (if allowed)

### Back Office Admin

- Full platform access
- Configure platform rules
- Configure completion modes
- Activate/deactivate merchants
- Override restrictions
- Access global reporting

### Merchant Support

- Merchant onboarding assistance
- Product/configuration review

### Customer Support

- Buyer assistance
- Refund handling
- Review responses

### Role Assignment

- Merchant Admins can assign and manage Store Managers for their stores
- Back Office Admins can activate/deactivate merchants

---
