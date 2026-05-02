# Authentication

**Maturity**: rough-draft
**Last updated**: 2026-04-13

## Related Features
- [Authorization](./authorization_feature.md) — role-based access depends on auth identity

## Specs & Plans
- [v1.0-auth](../specs/v1/v1.0-auth.md) — Status: shipped

## Decisions
- *None yet*

## Open Questions
- *None yet*

## Critical User Journeys

1. **Email registration** — Navigate to register page → fill email and password → submit → verify redirect to profile page and session exists
2. **Email login** — Navigate to login page → fill credentials → submit → verify redirect to profile page and session exists
3. **Anonymous-to-authenticated merge** — Browse as anonymous user → accumulate context (e.g. basket items) → login with existing account → verify anonymous data is merged into the authenticated account
4. **Profile management** — Login → navigate to profile page → update display name → upload avatar → verify changes persist after page reload
5. **Logout** — Login → click logout → verify session is destroyed and user is redirected to home page

---

## Requirements

### Registration

- Email/password registration
- OAuth registration (Google, GitHub)

### Login

- Email/password login
- OAuth login (Google, GitHub)

### Anonymous Sign-In

- Users may browse and interact with the marketplace without registering
- Anonymous users may perform all actions except ordering

### Anonymous-to-Authenticated Merge

When an anonymous user logs in:

- Basket is preserved

### Email Verification

- Email verification is required before ordering

### Password Reset

- Users may reset their password via email

### Logout

- Users may log out from any session

### Session Management

- Sessions managed via Supabase Auth
- Cookie-based session persistence

### Account Deletion (GDPR)

- User becomes anonymized
- Orders, reviews, and related entities remain
- Ownership references replaced with irreversible anonymized identity

---
