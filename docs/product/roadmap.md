# Product Roadmap

## Vision

Foodobox connects surplus food vendors with environmentally-conscious customers through a streamlined pickup marketplace, reducing food waste while providing value to both sides of the transaction.

## Versions

### V1 — Authentication & Identity `building`

**Features**: [auth](../features/auth_feature.md)
**Scope**: Authentication foundation — email/password, OAuth, anonymous sign-in with merge, profile management, GDPR deletion. Includes internal code quality work (f_ui migration, signals simplification, component API cleanup) and test infrastructure.

**Specs**:
- [v1.0-auth](./specs/v1/v1.0-auth.md) `shipped` — Authentication & identity management
- [v1.1-migrating-avatar-to-f_ui](./specs/v1/v1.1-migrating-avatar-to-f_ui.md) `shipped` — Migrate AvatarUpload and ProfileContent to f_ui
- [v1.2-migrating-register-form](./specs/v1/v1.2-migrating-register-form.md) `shipped` — Migrate RegisterForm and remaining components to f_ui
- [v1.3-remove-with-signals](./specs/v1/v1.3-remove-with-signals-in-favour-of-use-signals.md) `shipped` — Replace withSignals HOC with useSignals hook
- [v1.4-avatar-upload-improvement](./specs/v1/v1.4-avatar-upload-improvement.md) `shipped` — Final f_ui compliance
- [v1.5-remove-as-child](./specs/v1/v1.5-remove-as-child.md) `shipped` — Remove asChild pattern
- [v1.6-smoke-e2e-tests](./specs/v1/v1.6-smoke-e2e-tests.md) `shipped` — Smoke E2E tests
- [v1.7-auth-e2e-journeys](./specs/v1/v1.7-auth-e2e-journeys.md) `ready` — E2E browser tests for core auth user journeys

## Deferred

- OAuth e2e journeys (Google)
- Password reset e2e journey
- Email verification e2e journey
- Marketplace store discovery & browsing
- Ordering & checkout
- Payments & Stripe integration
- Reviews & ratings
- Vouchers & promotions
- Notifications
- Merchant portal
- Back office / admin
