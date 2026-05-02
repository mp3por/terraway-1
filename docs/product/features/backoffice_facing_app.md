# Back Office App

**Maturity**: rough-draft
**Last updated**: 2026-04-01
**Platforms**: Web portal (desktop web)

## Referenced Features
- [Authentication](./auth_feature.md)
- [Authorization](./authorization_feature.md)
- [Ratings](./ratings_feature.md)
- [Notifications](./notification_feature.md)
- [Audit](./audit_feature.md)
- [Payments](./payment_feature.md)

## Specs & Plans
- *None yet*

## Decisions
- *None yet*

## Open Questions
- *None yet*

---

## User Flows

### Platform Configuration (Back Office Admin)

- Configure platform rules
- Configure order completion modes (only_user, only_store, both, no_one)
- Override restrictions
- See [Ordering](./ordering_feature.md) for completion mode definitions

### Merchant Management (Back Office Admin)

- Activate/deactivate merchants
- Access global reporting
- See [Authorization](./authorization_feature.md) for admin permissions

### Merchant Support

- Merchant onboarding assistance
- Product/configuration review

### Customer Support

- Buyer assistance
- Refund handling (see [Payments](./payment_feature.md) for refund rules)
- Review responses

### Review Moderation

- Approve or reject submitted reviews
- See [Ratings](./ratings_feature.md) for moderation workflow

### Audit

- View audit logs for all system mutations
- See [Audit](./audit_feature.md) for logged fields

## Platform Requirements

- Desktop web portal
- Not designed for mobile use

---
