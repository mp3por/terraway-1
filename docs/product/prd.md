# Foodobox — Product Requirements Document (MVP)

---

## 1. Product Vision

Foodobox is a marketplace for surplus food that enables merchants to sell unsold food at a mandatory minimum **40% discount**, allowing buyers to discover nearby offers and reserve them for **in-store pickup**.

Platform goals:

- Reduce food waste
- Make quality food more affordable
- Help merchants recover value from surplus inventory

Foodobox is a **pickup-only marketplace**.
Delivery, shipping, and logistics are not supported.

### Pricing Model

- Merchant enters **shelf price**.
- Merchant selects discount (minimum 40%).
- System automatically calculates and displays discounted price.
- Back Office and merchants may apply larger discounts.
- Price changes never affect existing orders.
- Definition of surplus food is merchant responsibility.

display_price = shelf_price \* (1 - discount_percentage)

---

## 2. Platforms

### Buyers

- Web application
- Mobile app (mobile wrapper loading web application)

Both are always feature-synchronized.

### Merchants

- Web portal (desktop web)

### Back Office

- Web portal (desktop web)

---

## 3. User Roles (Summary)

Detailed capabilities and permissions are defined in [authorization_feature](./features/authorization_feature.md). Authentication flows (anonymous users, email verification, account deletion) are defined in [auth_feature](./features/auth_feature.md).

| Role | Key Capabilities |
|------|-----------------|
| **Buyer** | Browse marketplace, search/filter/sort stores, add to basket, create orders, pay, cancel orders, favourite stores/products, receive notifications, leave reviews, view impact stats |
| **Merchant Admin** | Manage merchant account, manage billing, create/manage stores, create/manage products, view reports/orders, manage store managers, complete orders |
| **Store Manager** | Manage assigned stores, manage products, update availability, adjust quantities/pickup hours, view/manage orders, complete orders |
| **Back Office Admin** | Full platform access, configure platform rules, configure completion modes, activate/deactivate merchants, override restrictions, access global reporting |
| **Merchant Support** | Merchant onboarding assistance, product/configuration review |
| **Customer Support** | Buyer assistance, refund handling, review responses |

---

## 4. Business Rules

These are cross-cutting constraints that apply across multiple features.

### Marketplace Structure

- Merchants may have multiple stores.
- Stores represent physical pickup locations.
- Products belong to exactly one store.
- Basket is limited to **one store**.
- Adding a product from another store silently resets the basket.
- Basket validation occurs at checkout.
- Orders may include multiple products from the same store.
- Minimum discount: **40%**.

### Multi-Currency

- Currency defined per store.
- All products inherit store currency.
- Basket contains single currency implicitly.
- Prices displayed only in native currency.
- Cross-currency checkout impossible.

---

## 5. Feature Index

Detailed requirements for each functionality area live in individual feature files. Each file tracks its own maturity level and links to related specs, plans, and decisions.

| Feature | File | Maturity | Description |
|---------|------|----------|-------------|
| Authentication | [auth_feature](./features/auth_feature.md) | rough-draft | Registration, login, OAuth, anonymous sign-in, merge, email verification, password reset, account deletion |
| Authorization | [authorization_feature](./features/authorization_feature.md) | rough-draft | Roles, permissions, role hierarchy, role assignment |
| Marketplace | [marketplace_feature](./features/marketplace_feature.md) | rough-draft | Store/product catalog, discovery, browsing, filters, sorting, availability, pickup logic |
| Ordering | [ordering_feature](./features/ordering_feature.md) | rough-draft | Basket, checkout flow, order creation, order lifecycle, completion |
| Payments | [payment_feature](./features/payment_feature.md) | rough-draft | Stripe, payment methods, capture, refunds, cancellations, vouchers |
| Notifications | [notification_feature](./features/notification_feature.md) | rough-draft | Transactional emails, push notifications, Viber, channels, opt-in/out |
| Favourites | [favourites_feature](./features/favourites_feature.md) | rough-draft | Favourite stores/products, availability-triggered alerts |
| Loyalty | [loyalty_feature](./features/loyalty_feature.md) | rough-draft | Impact stats, loyalty progress, environmental metrics |
| Ratings | [ratings_feature](./features/ratings_feature.md) | rough-draft | Reviews, ratings, moderation, merchant replies |
| Audit | [audit_feature](./features/audit_feature.md) | rough-draft | Mutation logging, audit trail |
| Accounting | [accounting_feature](./features/accounting_feature.md) | rough-draft | Reports, invoices, financial reconciliation (placeholder) |
| Referral | [referral_feature](./features/referral_feature.md) | rough-draft | Referral program (placeholder — currently a non-goal) |
| Localization | [localization_feature](./features/localization_feature.md) | rough-draft | Multi-language support, locale routing |

### App Experience Files

| App | File | Maturity | Description |
|-----|------|----------|-------------|
| User-Facing App | [user_facing_app](./features/user_facing_app.md) | rough-draft | Buyer UX, user flows, web + mobile platforms |
| Merchant-Facing App | [merchant_facing_app](./features/merchant_facing_app.md) | rough-draft | Merchant portal UX, onboarding, desktop platform |
| Back Office App | [backoffice_facing_app](./features/backoffice_facing_app.md) | rough-draft | Admin portal UX, moderation, configuration, desktop platform |

---

## 6. Non-Goals (MVP)

- Delivery or shipping
- Courier logistics
- Subscription meal plans
- Algorithmic ranking penalties
- Referral program
- Support tickets
- Help center
- Store closure calendar
- Advanced operational tooling

---
