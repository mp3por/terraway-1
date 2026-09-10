# Authentication

**Maturity**: stable
**Last updated**: 2026-05-03

## Related Features
- *None yet* — authentication is a cross-cutting concern that underlies all other features

## Specs & Plans
- *None yet*

## Decisions
- **2026-05-03** — Email/password only. No SSO or OAuth in v1.
- **2026-05-03** — Users are provisioned via self-registration (email + password). No invite-only flow.
- **2026-05-03** — A user may hold multiple roles simultaneously (e.g. trader + management).
- **2026-05-03** — Anonymous sign-in is not used. All users must be authenticated with a named account.
- **2026-05-03** — Password reset flow deferred to post-v1.
- **2026-05-03** — Session lifecycle on role change deferred to post-v1. Standard Supabase session defaults apply.

## Open Questions
- *None*

## Critical User Journeys
- **Trader signs in with email/password and reaches profile page** — navigate to login → enter valid credentials → submit → land on profile page
- **Unauthenticated user is redirected to login** — navigate to a protected route without a session → redirected to login page

---

## Requirements

### Roles

The platform has three roles, each with distinct access. A single user may hold more than one role.

| Role | Description | Access |
|------|-------------|--------|
| **Trader** | Books gas deals across exchanges, customer systems, phone, email, and bilateral negotiation. | Trade entry and import; daily balance view; estimated price correction. |
| **Finance** | Owns monthly financial closing, invoicing, and reporting. | Final price validation; monthly finance view; invoice-ready aggregates. |
| **Management** | Oversees commercial performance and risk. | Read-only dashboards: turnover, profit, margin, balancing costs, performance by customer / supplier / contract / period. |

### Authentication

- Authentication is powered by **Supabase Auth** with email/password as the only identity provider.
- Anonymous sign-in is not used.
- Every session must have at least one assigned role before accessing any protected resource.
- Role(s) are stored on the user record and enforced via **Supabase Row Level Security (RLS)** policies on all tables.

### Provisioning

- Users register with email and password. No admin invitation flow is required at v1.
- Role assignment after registration is handled by an admin (exact mechanism TBD in the spec).

### Authorisation

- Access control is role-based. Each role has a fixed permission set — no per-user overrides in v1.
- Users with multiple roles get the union of those roles' permissions.
- RLS policies enforce data visibility and mutability at the database level; application-layer checks may mirror these for UX purposes but are not the security boundary.
- **Management** role is read-only across all domain data.
- **Finance** role can read all domain data and write final prices and financial report fields.
- **Trader** role can create and edit trades and estimated prices; cannot access finance-only fields or management dashboards.

### Session & Password

- Standard Supabase session defaults apply (no custom lifetime or inactivity timeout at v1).
- Password reset flow is out of scope for v1.

### Audit

- Every trade and price change must be attributable to an authenticated user (who + when). See goal G7 — Auditability.
- The authenticated user identity is captured automatically on write operations; manual attribution is not allowed.
