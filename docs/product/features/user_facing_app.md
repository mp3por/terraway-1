# User-Facing App

**Maturity**: rough-draft
**Last updated**: 2026-04-01
**Platforms**: Web application, Mobile app (mobile wrapper loading web application)

## Referenced Features
- [Authentication](./auth_feature.md)
- [Marketplace](./marketplace_feature.md)
- [Ordering](./ordering_feature.md)
- [Payments](./payment_feature.md)
- [Favourites](./favourites_feature.md)
- [Loyalty](./loyalty_feature.md)
- [Ratings](./ratings_feature.md)
- [Notifications](./notification_feature.md)
- [Localization](./localization_feature.md)

## Specs & Plans
- *None yet*

## Decisions
- *None yet*

## Open Questions
- *None yet*

---

## User Flows

### Browse & Discover

- Browse marketplace anonymously (no registration required)
- Search stores by name
- Filter stores: available now, in stock, food type, diet type, allergens, pickup time window (see [Marketplace](./marketplace_feature.md) for filter definitions)
- Sort stores: distance (default), price, rating (see [Marketplace](./marketplace_feature.md) for sorting rules)
- Switch between list view and map view
- View store detail page: name, address, operating hours, rating, daily products

### Basket & Checkout

- Add products to basket (single-store constraint)
- Select quantity up to availability
- Proceed to checkout
- Select payment method
- Apply voucher (see [Payments](./payment_feature.md) for voucher rules)
- Confirm and pay

### Order Management

- View order history
- View active orders with pickup details
- Cancel orders (see [Payments](./payment_feature.md) for cancellation/refund rules)
- Complete orders manually if allowed (see [Ordering](./ordering_feature.md) for completion modes)

### Account

- Register (email/password or OAuth)
- Login / logout
- Manage profile
- Reset password
- Delete account (GDPR)
- See [Authentication](./auth_feature.md) for full auth flows

### Favourites

- Favourite stores and products
- Receive availability alerts
- See [Favourites](./favourites_feature.md) for notification triggers

### Impact & Loyalty

- View environmental impact stats (money saved, food saved, CO2 prevented)
- View loyalty progress
- See [Loyalty](./loyalty_feature.md) for metric definitions

### Reviews

- Leave reviews on completed/cancelled orders
- Edit existing reviews
- See [Ratings](./ratings_feature.md) for moderation rules

## Platform Requirements

- Mobile-friendly responsive design
- Mobile wrapper (loading web application) always feature-synchronized with web
- Both web and mobile wrapper share the same codebase

---
