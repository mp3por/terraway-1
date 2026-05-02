# Plan: PRD Restructuring — Modular Feature Documentation

**Spec**: none (documentation restructuring, not a feature implementation)
**Final location**: Copy this plan to `docs/product/specs/prd-restructuring-plan.md` before execution.

## Scope
Documentation only — no code changes. Affects `docs/product/`, `AGENTS.md`, `.opencode/skills/product-docs/SKILL.md`, `.opencode/commands/product.md`, `.opencode/commands/plan.md`, `.opencode/agents/ask.md`, and `docs/product/specs/v1.0-auth.md`.

## Summary
Restructure the monolithic PRD into a thin overview + 16 modular feature files. Each feature file is independently iterable with its own maturity tracking, links to specs/plans/decisions, and an Open Questions section. Update all AI tooling that references `prd.md` to reflect the new structure.

## Prerequisites
None.

## Files to create / modify

| # | Action | File path | Purpose |
|---|--------|-----------|---------|
| 1 | create | `docs/product/features/` | Directory for feature files |
| 2 | modify | `docs/product/prd.md` | Slim down to overview + cross-cutting rules + feature index |
| 3 | create | `docs/product/features/auth_feature.md` | Authentication flows |
| 4 | create | `docs/product/features/authorization_feature.md` | Roles, permissions, hierarchy |
| 5 | create | `docs/product/features/marketplace_feature.md` | Store/product catalog, discovery, availability |
| 6 | create | `docs/product/features/ordering_feature.md` | Basket, checkout, order lifecycle, completion |
| 7 | create | `docs/product/features/payment_feature.md` | Stripe, payment methods, refunds, vouchers, multi-currency |
| 8 | create | `docs/product/features/notification_feature.md` | Transactional emails, push, Viber, channels |
| 9 | create | `docs/product/features/favourites_feature.md` | Favourite stores, products, availability alerts |
| 10 | create | `docs/product/features/loyalty_feature.md` | Impact stats, loyalty progress |
| 11 | create | `docs/product/features/ratings_feature.md` | Reviews, ratings, moderation |
| 12 | create | `docs/product/features/audit_feature.md` | Mutation logging, audit trail |
| 13 | create | `docs/product/features/accounting_feature.md` | Reports, invoices (placeholder) |
| 14 | create | `docs/product/features/referral_feature.md` | Referral program (placeholder) |
| 15 | create | `docs/product/features/localization_feature.md` | Multi-language support |
| 16 | create | `docs/product/features/user_facing_app.md` | Buyer UX, flows, platform specs |
| 17 | create | `docs/product/features/merchant_facing_app.md` | Merchant portal UX, platform specs |
| 18 | create | `docs/product/features/backoffice_facing_app.md` | Back office portal UX, platform specs |
| 19 | modify | `docs/product/specs/v1.0-auth.md` | Update PRD section references to feature file links |
| 20 | modify | `AGENTS.md` | Update product docs table to reflect new structure |
| 21 | modify | `.opencode/skills/product-docs/SKILL.md` | Add feature file template, update doc structure table |
| 22 | modify | `.opencode/commands/product.md` | Reference feature files in context loading |
| 23 | modify | `.opencode/commands/plan.md` | Reference feature files instead of monolithic PRD |
| 24 | modify | `.opencode/agents/ask.md` | Reference feature files instead of monolithic PRD |

## Step-by-step

### Step 1: Create feature directory and feature file template
**Status: done**
**Files**: `docs/product/features/` (create directory)
**Do**:
- Create `docs/product/features/` directory

Both feature files and app files use a common template. The templates are defined in Step 17 (within the product-docs skill update) and applied starting in Step 3.

**Feature file template:**
```markdown
# Feature Name

**Maturity**: rough-draft
**Last updated**: YYYY-MM-DD

## Related Features
- [Feature Name](./feature_file.md) — relationship note

## Specs & Plans
- *None yet*

## Decisions
- *None yet*

## Open Questions
- *None yet*

---

## Requirements

(content extracted from PRD)
```

**App file template:**
```markdown
# App Name

**Maturity**: rough-draft
**Last updated**: YYYY-MM-DD
**Platforms**: (e.g., Web, Mobile wrapper)

## Referenced Features
- [feature_name](./feature_file.md)

## Specs & Plans
- *None yet*

## Decisions
- *None yet*

## Open Questions
- *None yet*

---

## User Flows

(flow descriptions referencing feature files for business logic)

## Platform Requirements

(responsive, mobile wrapper, browser support, etc.)
```

**Acceptance criteria**:
- [ ] `docs/product/features/` directory exists

**Verify**: Directory exists

---

### Step 2: Slim down prd.md to overview + cross-cutting rules + feature index
**Status: done**
**Files**: `docs/product/prd.md` (modify)
**Do**:
- Keep §1 (Product Vision) including Pricing Model — as-is
- Keep §2 (Platforms) — as-is
- Keep §3 (User Roles) — slim down to a summary table of roles and their high-level capabilities (3-5 bullet points each). Remove detailed rules (anonymous user merge, email verification, GDPR) — those move to feature files
- Absorb §4 (Marketplace Structure) as a new "Business Rules" section — these are cross-cutting constraints (single-store basket, minimum discount, products belong to one store, etc.)
- Absorb §15 (Multi-Currency) into "Business Rules" — this is a cross-cutting constraint
- Keep §17 (Non-Goals) — as-is
- Replace §5-§14, §16 with a **Feature Index** table linking to the new feature files, with columns: Feature | File | Maturity | Description
- Remove all detailed requirements content that moved to feature files

**Acceptance criteria**:
- [ ] prd.md contains: Product Vision (with Pricing Model), Platforms, User Roles (summary only), Business Rules (from §4 + §15), Feature Index (links to all 16 feature files), Non-Goals
- [ ] No detailed feature requirements remain in prd.md — they live in feature files
- [ ] All 16 feature files are linked in the Feature Index
- [ ] Business Rules section covers: single-store basket, min 40% discount, pickup-only, products belong to one store, currency per store, multi-currency constraints

**Verify**: Read prd.md, confirm it's concise (~100-150 lines) and all links are present

---

### Step 3: Create auth_feature.md
**Status: done**
**Files**: `docs/product/features/auth_feature.md` (create)
**Do**:
- Extract from PRD §3: anonymous user rules (anonymous browsing, merge on login, basket preservation), email verification requirement, account deletion/GDPR/anonymization
- Content covers: registration (email/password), login, OAuth (Google, GitHub), anonymous sign-in, anonymous-to-authenticated merge, email verification gate, password reset, logout, session management
- Related features: [authorization_feature](./authorization_feature.md) — role-based access depends on auth identity
- Specs & Plans: [v1.0-auth](../specs/v1.0-auth.md) — Status: shipped

**Acceptance criteria**:
- [ ] File follows the feature file template
- [ ] Contains all auth-related requirements extracted from PRD §3
- [ ] Links to authorization_feature.md and v1.0-auth.md
- [ ] Maturity set to `rough-draft`, date set to today

**Verify**: Read file, confirm template adherence and content completeness

---

### Step 4: Create authorization_feature.md
**Status: done**
**Files**: `docs/product/features/authorization_feature.md` (create)
**Do**:
- Extract from PRD §3: all role definitions and their capabilities — Buyer, Merchant Admin, Merchant Store Manager, Back Office Admin, Merchant Support, Customer Support
- Content covers: role hierarchy, permissions per role, role assignment (who can assign store managers, etc.), merchant activation/deactivation by back office
- Related features: [auth_feature](./auth_feature.md) — identity management, [merchant_facing_app](./merchant_facing_app.md) — merchant role UX, [backoffice_facing_app](./backoffice_facing_app.md) — back office role UX
- Note: The detailed "what each role can do" lives here; the "how they experience it" lives in the app files

**Acceptance criteria**:
- [ ] File follows the feature file template
- [ ] Contains all role definitions and capability lists from PRD §3
- [ ] Covers: Buyer, Merchant Admin, Store Manager, Back Office Admin, Merchant Support, Customer Support
- [ ] Links to auth_feature.md, merchant_facing_app.md, backoffice_facing_app.md

**Verify**: Read file, confirm all 6 roles are present with their capabilities

---

### Step 5: Create marketplace_feature.md
**Status: done**
**Files**: `docs/product/features/marketplace_feature.md` (create)
**Do**:
- Extract from PRD §5 (Store Discovery & Browsing): anonymous browsing, store detail page, display modes (list/map), filters, sorting
- Extract from PRD §6 (Product Availability & Pickup Logic): day/time/quantity definitions, quantity reset, sold out, purchase windows, environmental metrics
- Content covers: store structure (merchant → stores → products), product model, discovery and browsing, filters (available now, in stock, food type, diet type, allergens, pickup time), sorting (distance, price, rating), display modes (list, map), store detail page layout, product availability and pickup logic
- Related features: [ordering_feature](./ordering_feature.md) — basket and checkout consume catalog data, [payment_feature](./payment_feature.md) — pricing display, [ratings_feature](./ratings_feature.md) — store/product ratings shown in discovery

**Acceptance criteria**:
- [ ] File follows the feature file template
- [ ] Contains all content from PRD §5 and §6
- [ ] Covers: store structure, discovery, browsing, filters, sorting, display modes, availability, pickup logic
- [ ] Links to ordering_feature.md, payment_feature.md, ratings_feature.md

**Verify**: Read file, confirm PRD §5 and §6 content is fully captured

---

### Step 6: Create ordering_feature.md
**Status: done**
**Files**: `docs/product/features/ordering_feature.md` (create)
**Do**:
- Extract from PRD §7 (Ordering & Checkout): basket rules, order creation (one order per product, no parent order), checkout flow (authorize → lock → validate → create → finalize), availability failure handling
- Extract from PRD §9 (Order Completion): automatic completion (23:59 store timezone), manual completion (after pickup start), actors (buyer, merchant dashboard, merchant PIN), completion modes (only_user, only_store, both, no_one), PIN generation and invalidation
- Content covers: basket (single-store, per-session, quantity selection), checkout flow, order creation model, order lifecycle, automatic completion, manual completion, completion modes, PINs
- Related features: [marketplace_feature](./marketplace_feature.md) — product availability feeds basket, [payment_feature](./payment_feature.md) — payment authorization and capture, [notification_feature](./notification_feature.md) — order status notifications

**Acceptance criteria**:
- [ ] File follows the feature file template
- [ ] Contains all content from PRD §7 and §9
- [ ] Covers: basket rules, checkout flow, order creation, order lifecycle, completion (auto + manual), completion modes, PINs
- [ ] Links to marketplace_feature.md, payment_feature.md, notification_feature.md

**Verify**: Read file, confirm PRD §7 and §9 content is fully captured

---

### Step 7: Create payment_feature.md
**Status: done**
**Files**: `docs/product/features/payment_feature.md` (create)
**Do**:
- Extract from PRD §8 (Payments, Refunds & Cancellations): Stripe, payment methods (card, Apple Pay, Google Pay, Edenred, at-store), saveable methods, payment capture (manual completion vs end-of-day), buyer cancellation rules, store cancellation rules, at-store payment, refund rules
- Extract from PRD §10 (Vouchers & Promotions): voucher capabilities (fixed/percentage, one-time/reusable, date-bound, buyer-specific, store/merchant restrictions, currency restrictions, store-paid/platform-paid), voucher rules (one per order, currency mismatch, after mandatory discount, redeemed at checkout finish, restored on cancel), Stripe edge cases (total=0, 0<total<€1)
- Related features: [ordering_feature](./ordering_feature.md) — checkout triggers payments, [marketplace_feature](./marketplace_feature.md) — pricing model

**Acceptance criteria**:
- [ ] File follows the feature file template
- [ ] Contains all content from PRD §8 and §10
- [ ] Covers: Stripe integration, payment methods, capture rules, cancellation policies (buyer + store), at-store payment, refund rules, vouchers (full §10)
- [ ] Links to ordering_feature.md, marketplace_feature.md

**Verify**: Read file, confirm PRD §8 and §10 content is fully captured

---

### Step 8: Create notification_feature.md
**Status: done**
**Files**: `docs/product/features/notification_feature.md` (create)
**Do**:
- Extract from PRD §11 (Favorites & Notifications): notification channels (email, mobile push, Viber), delivery model (best effort), mandatory transactional notifications (order created, cancelled, completed, pickup window changed), marketing notifications (enabled by default, user opt-out)
- Note: The "Favorites" part of §11 moves to favourites_feature.md; only the notification system stays here
- Related features: [favourites_feature](./favourites_feature.md) — favourite-triggered notifications, [ordering_feature](./ordering_feature.md) — order status notifications

**Acceptance criteria**:
- [ ] File follows the feature file template
- [ ] Contains notification-related content from PRD §11
- [ ] Covers: channels, delivery model, transactional notifications list, marketing notifications, opt-out
- [ ] Does NOT contain favorites functionality (that's in favourites_feature.md)

**Verify**: Read file, confirm clean separation from favourites

---

### Step 9: Create favourites_feature.md
**Status: done**
**Files**: `docs/product/features/favourites_feature.md` (create)
**Do**:
- Extract from PRD §11 (Favorites & Notifications): favourite product (notify on availability start), notify when quantity drops below 50%
- Related features: [notification_feature](./notification_feature.md) — delivery mechanism, [marketplace_feature](./marketplace_feature.md) — product availability triggers

**Acceptance criteria**:
- [ ] File follows the feature file template
- [ ] Contains favorites-related content from PRD §11
- [ ] Covers: favourite product, favourite store, availability-triggered notifications

**Verify**: Read file

---

### Step 10: Create loyalty_feature.md
**Status: done**
**Files**: `docs/product/features/loyalty_feature.md` (create)
**Do**:
- Extract from PRD §12 (Buyer Impact & Loyalty): profile stats (money saved, estimated food saved kg, estimated CO₂ prevented, completed orders, loyalty progress), environmental metrics defined per product and editable anytime, loyalty visual-only in MVP (no rewards)
- Related features: [marketplace_feature](./marketplace_feature.md) — product-level environmental metrics

**Acceptance criteria**:
- [ ] File follows the feature file template
- [ ] Contains all content from PRD §12

**Verify**: Read file

---

### Step 11: Create ratings_feature.md
**Status: done**
**Files**: `docs/product/features/ratings_feature.md` (create)
**Do**:
- Extract from PRD §13 (Reviews, Ratings & Trust): one review per completed/cancelled order, rating mandatory, text/photos optional, moderation (back office approval), merchant replies (after approval only), editing (returns to moderation), ratings don't influence ranking
- Related features: [ordering_feature](./ordering_feature.md) — review eligibility tied to order status, [authorization_feature](./authorization_feature.md) — back office moderation permissions

**Acceptance criteria**:
- [ ] File follows the feature file template
- [ ] Contains all content from PRD §13

**Verify**: Read file

---

### Step 12: Create audit_feature.md
**Status: done**
**Files**: `docs/product/features/audit_feature.md` (create)
**Do**:
- Extract from PRD §16 (Audit Logging): all system mutations must log (actor ID, entity type, entity ID, before state, after state, timestamp), SYSTEM actor for system-generated actions
- Related features: all features that produce mutations

**Acceptance criteria**:
- [ ] File follows the feature file template
- [ ] Contains all content from PRD §16

**Verify**: Read file

---

### Step 13: Create placeholder feature files (accounting, referral, localization)
**Status: done**
**Files**: `docs/product/features/accounting_feature.md` (create), `docs/product/features/referral_feature.md` (create), `docs/product/features/localization_feature.md` (create)
**Do**:
- `accounting_feature.md`: Placeholder — not in current PRD. Requirements section states "Requirements to be defined. Expected scope: accounting reports, invoices, financial reconciliation, merchant payouts." Maturity: rough-draft.
- `referral_feature.md`: Placeholder — currently a PRD non-goal (§17). Requirements section states "Currently a non-goal for MVP (PRD §17). Requirements to be defined when this feature enters scope." Maturity: rough-draft.
- `localization_feature.md`: Extract from PRD §2 (Localization): supported locales (EN, BG), default locale (BG). Add current i18n implementation notes: URL-based locale routing, next-intl framework, Cyrillic font support. Related features: all user-facing features require localized strings.

**Acceptance criteria**:
- [ ] 3 files created following the feature file template
- [ ] accounting_feature.md is clearly a placeholder with future scope outlined
- [ ] referral_feature.md references PRD §17 non-goal status
- [ ] localization_feature.md contains PRD §2 content plus implementation context

**Verify**: Read all 3 files

---

### Step 14: Create app files (user_facing_app, merchant_facing_app, backoffice_facing_app)
**Status: done**
**Files**: `docs/product/features/user_facing_app.md` (create), `docs/product/features/merchant_facing_app.md` (create), `docs/product/features/backoffice_facing_app.md` (create)
**Do**:
- `user_facing_app.md`:
  - Platforms: Web application, Mobile app (mobile wrapper loading web application)
  - Referenced features: auth, marketplace, ordering, payment, favourites, loyalty, ratings, notification, localization
  - User flows: browse marketplace → search/filter stores → view store detail → add to basket → checkout → pay → receive order confirmation → pick up → complete order. Also: register/login, manage profile, manage favourites, view impact stats, leave reviews, cancel orders
  - Platform requirements: mobile-friendly responsive design, mobile wrapper feature-synchronized with web
  - Extract relevant UX details from PRD §2 (buyer platforms), §5 (display modes, filters — reference marketplace_feature for details)
- `merchant_facing_app.md`:
  - Platforms: Web portal (desktop web)
  - Referenced features: auth, authorization, marketplace, ordering, payment, ratings, notification
  - User flows: manage merchant account, manage billing, create/manage stores, create/manage products, view/manage orders, complete orders, view reports, manage store managers
  - Platform requirements: desktop web
  - Extract from PRD §2 (merchant platforms), §3 (Merchant Admin + Store Manager capabilities — reference authorization_feature for details), §14 (Merchant Onboarding): self-registration, back office activation, sell before billing, payouts blocked until billing
- `backoffice_facing_app.md`:
  - Platforms: Web portal (desktop web)
  - Referenced features: auth, authorization, ratings, notification, audit, payment
  - User flows: configure platform rules, configure completion modes, activate/deactivate merchants, access global reporting, merchant onboarding assistance, product/config review, buyer assistance, refund handling, review moderation, review responses
  - Platform requirements: desktop web
  - Extract from PRD §2 (back office platforms), §3 (Back Office roles — reference authorization_feature for details)

**Acceptance criteria**:
- [ ] 3 files created following the app file template
- [ ] Each lists referenced features with links
- [ ] user_facing_app.md covers: buyer flows, web + mobile platforms
- [ ] merchant_facing_app.md covers: merchant flows, onboarding (from PRD §14), desktop platform
- [ ] backoffice_facing_app.md covers: admin flows, moderation, configuration, desktop platform
- [ ] App files reference feature files for business logic, don't duplicate it

**Verify**: Read all 3 files, confirm no business logic duplication

---

### Step 15: Update v1.0-auth.md references
**Status: done**
**Files**: `docs/product/specs/v1.0-auth.md` (modify)
**Do**:
- Replace all "PRD §3" references with links to `features/auth_feature.md` and/or `features/authorization_feature.md` as appropriate
- Replace "PRD §14" reference (merchant onboarding, out of scope) with `features/merchant_facing_app.md`
- Replace "PRD §11" reference (notification preferences, out of scope) with `features/notification_feature.md`
- Replace "PRD §12" reference (loyalty stats, out of scope) with `features/loyalty_feature.md`
- Replace "PRD §17" reference (referral, non-goal) with `features/referral_feature.md`
- Ensure all links use relative paths from `specs/` to `features/` (i.e. `../features/auth_feature.md`)

**Acceptance criteria**:
- [ ] No "PRD §" references remain in v1.0-auth.md
- [ ] All references now link to the appropriate feature file
- [ ] Relative paths are correct (from `specs/` to `features/`)

**Verify**: Read file, grep for "PRD §" — should find zero matches

---

### Step 16: Update AGENTS.md
**Status: done**
**Files**: `AGENTS.md` (modify)
**Do**:
- In the "Product Documentation" table, update the `docs/product/prd.md` description from "Product requirements document — features, user roles, business rules" to "Product overview — vision, platforms, business rules, feature index"
- Add a new row: `docs/product/features/` | "Modular feature documentation — one file per functionality area (auth, marketplace, ordering, etc.)"
- Optionally update the "Source of truth" intro paragraph to mention the feature files

**Acceptance criteria**:
- [ ] AGENTS.md Product Documentation table updated with new prd.md description
- [ ] New `docs/product/features/` row added
- [ ] Description accurately reflects the new structure

**Verify**: Read AGENTS.md, confirm table is correct

---

### Step 17: Update product-docs skill
**Status: done**
**Files**: `.opencode/skills/product-docs/SKILL.md` (modify)
**Do**:
- Update the "Documentation Structure" table: change `docs/product/prd.md` description to "Product overview — vision, business rules, feature index", add `docs/product/features/*.md` row as "Modular feature documentation"
- Add the feature file template and app file template (from Step 1) to the skill as reusable templates
- Add a new section "Feature File Conventions" explaining: maturity levels (rough-draft → refined → stable), when to use Open Questions vs Decisions, how app files reference feature files

**Acceptance criteria**:
- [ ] Documentation Structure table updated
- [ ] Feature file template added
- [ ] App file template added
- [ ] "Feature File Conventions" section added

**Verify**: Read skill file, confirm templates and conventions are present

---

### Step 18: Update AI commands (product, plan, ask)
**Status: done**
**Files**: `.opencode/commands/product.md` (modify), `.opencode/commands/plan.md` (modify), `.opencode/agents/ask.md` (modify)
**Do**:
- `product.md` — In "Load product context" (§1), add: "Read relevant files in `docs/product/features/` (if working on specific features)". Change `prd.md` description from "Master requirements" to "Product overview and feature index". Add a new action `feature` to the Available Actions table: `/product feature auth_feature "refine auth requirements"` — for iterating on a specific feature file.
- `plan.md` — In "Read relevant docs" (§3), change `docs/product/prd.md` reference to: `docs/product/prd.md` — product overview and business rules; `docs/product/features/` — relevant feature files for the area being planned.
- `ask.md` — Change "Reference `docs/product/prd.md` for product requirements" to "Reference `docs/product/prd.md` for product overview and `docs/product/features/` for detailed feature requirements"

**Acceptance criteria**:
- [ ] product.md references feature files in context loading
- [ ] product.md has a `feature` action for iterating on individual features
- [ ] plan.md references both prd.md and feature files
- [ ] ask.md references both prd.md and feature files

**Verify**: Read all 3 files, confirm references are updated

---

### Step 19: Update product decision log
**Status: done**
**Files**: `docs/product/log.md` (modify)
**Do**:
- Add an entry: "**2026-04-01** — Restructured PRD into modular feature documentation. Monolithic `prd.md` split into 16 feature files under `docs/product/features/`. PRD now serves as product overview with cross-cutting business rules and feature index. Each feature file has maturity tracking, links to specs/plans/decisions, and Open Questions section. See `docs/product/prd.md` Feature Index for the complete list."

**Acceptance criteria**:
- [ ] Log entry added with today's date
- [ ] Entry describes the restructuring clearly

**Verify**: Read log.md

---

### Step 20: Verify completeness
**Status: done**
**Files**: None (verification only)
**Do**:
- Verify all 16 feature files exist in `docs/product/features/`
- Verify prd.md Feature Index links all 16 files
- Verify no PRD content was lost (every §5-§16 section's content exists in exactly one feature file)
- Verify v1.0-auth.md has no broken "PRD §" references
- Verify AGENTS.md, product-docs skill, and AI commands all reference the new structure

**Acceptance criteria**:
- [ ] 16 files in `docs/product/features/`
- [ ] prd.md links all 16
- [ ] No content lost from original PRD
- [ ] No broken references in v1.0-auth.md
- [ ] AI tooling updated (AGENTS.md, skill, 3 commands)

**Verify**: File count check, link verification, content comparison

## Database changes (if any)
None.

## i18n changes (if any)
None.

## Test coverage
N/A — documentation only.

## Content mapping (reference for extraction)

This table shows which PRD sections go where:

| PRD Section | Destination | Notes |
|---|---|---|
| §1 Product Vision + Pricing Model | **stays in prd.md** | |
| §2 Platforms | **stays in prd.md** (platforms), `localization_feature.md` (localization), referenced in app files | |
| §3 User Roles — Buyer | `auth_feature.md` (anonymous, email verification, GDPR), `authorization_feature.md` (buyer capabilities) | Split between auth and authorization |
| §3 User Roles — Merchant Admin | `authorization_feature.md` | |
| §3 User Roles — Store Manager | `authorization_feature.md` | |
| §3 User Roles — Back Office | `authorization_feature.md` | |
| §4 Marketplace Structure | **stays in prd.md** as "Business Rules" | Cross-cutting constraints |
| §5 Store Discovery & Browsing | `marketplace_feature.md` | |
| §6 Product Availability & Pickup Logic | `marketplace_feature.md` | |
| §7 Ordering & Checkout | `ordering_feature.md` | |
| §8 Payments, Refunds & Cancellations | `payment_feature.md` | |
| §9 Order Completion | `ordering_feature.md` | |
| §10 Vouchers & Promotions | `payment_feature.md` | |
| §11 Favorites | `favourites_feature.md` | |
| §11 Notifications | `notification_feature.md` | §11 split between two feature files |
| §12 Buyer Impact & Loyalty | `loyalty_feature.md` | |
| §13 Reviews, Ratings & Trust | `ratings_feature.md` | |
| §14 Merchant Onboarding | `merchant_facing_app.md` | UX/flow for merchant experience |
| §15 Multi-Currency | **stays in prd.md** as "Business Rules" | Cross-cutting constraint |
| §16 Audit Logging | `audit_feature.md` | |
| §17 Non-Goals | **stays in prd.md** | |

## Verification
- After all steps: verify all files exist, all links resolve, no content lost from original PRD.
