# Frontend coding standards

This document describes coding standards for **UI and browser-side logic** in foodobox-api-web-2. **Shared rules** (Zod, boundaries, imports, parameter validation, tests) are in [CODING_STANDARDS_CROSS_CUTTING.md](./CODING_STANDARDS_CROSS_CUTTING.md). The **HTTP API and server layers** are covered in [CODING_STANDARDS_BACK_END.md](./CODING_STANDARDS_BACK_END.md).

---

## Component-Service Architecture

- **Components** – Responsible for UI only: rendering, composing children, wiring event handlers, and displaying state.
- **Services** – Responsible for business logic: orchestrating flows, calling APIs, transforming data, and returning results.
- **Services are unit tested** – Business logic lives in testable, framework-agnostic modules.

---

## Frontend Implementation Order

When implementing frontend features, follow this order. Each step builds on the previous one. If a step requires a backend API endpoint that does not exist, **stop and create the backend first** — do not add backend steps to a frontend plan.

| Step | What | Details | Tests |
|------|------|---------|-------|
| 1 | **Data layer** | API models (`*_api.ts`), form data schemas (`*_form_data_schema.ts`) | Unit tests for schemas and mappers |
| 2 | **Browser services** | API calls via `apiClient`, business logic, discriminated union returns | Unit tests (mock `apiClient`, spy-wrap validation) |
| 3 | **F_UI wrappers** | Install shadcn components (`npx shadcn@latest add`), create wrappers in `f_ui/` | Unit tests (mock base components, assert call params) |
| 4 | **Translations** | Add keys to both `en.json` and `bg.json` under appropriate namespaces | — |
| 5 | **Feature components** | Compose browser services + F_UI wrappers, wire event handlers | Unit tests (mock services + F_UI, assert delegation + hierarchy) |
| 6 | **Pages** | Thin server components — layout, metadata, compose feature components | — |
| 7 | **E2E tests** | Critical user journeys via Playwright | Multi-step flow tests |

**Why this order**: Data layer and services must exist before components can consume them. F_UI wrappers must exist before feature components can compose them. Translations must exist before components can render user-facing strings.

---

### Component responsibilities

A component's job is to:

- **Render** – Produce DOM and compose child components in the correct structure
- **Wire event handlers** – Connect user actions (clicks, form submits) to service calls
- **Handle UI state** – Loading indicators, error display, success feedback (toasts, navigation)
- **Configure dependencies** – Pass the right props to child components

A component does **not** contain business logic. It delegates to services and reacts to their results.

---

### Service responsibilities

A service's job is to:

- **Orchestrate flows** – Coordinate multiple steps (e.g. fetch a token, perform an action, finalize)
- **Call APIs and external systems** – Supabase, API routes, etc.
- **Transform data** – Validate, map, or aggregate as needed
- **Return results** – Success/failure with typed return values (see [Errors](#errors-and-service-results) below)

A service does **not** use React, DOM, or any UI framework. It is pure logic that can be unit tested in isolation.

---

### React boundary

Hooks and components own **when** to call services and how to reflect **loading / success / error** in the UI. Services stay free of React so they can run in tests without a renderer.

---

### Where components live

Under `src/components/`:

- **Feature areas** – e.g. `auth/`, `profile/` – screens and feature-specific composition
- **`f_ui/`** – Shared, project-prefixed building blocks (forms, buttons, cards) used across features
- **`ui/`** – Lower-level primitives (often wrapping Radix/shadcn-style pieces)

Route-level loading UI (for example `src/app/[locale]/loading.tsx`) should compose `f_ui` (`FSpinner`) with layout at the call site instead of introducing one-off wrappers around primitives.

### Cross-component styling (variant props, no asChild)

**Rule.** Wrappers in `f_ui/` must **not** expose `asChild`. Underlying components in `ui/` may still support `asChild` (shadcn / Radix); `f_ui` wrappers do not forward it.

**Pattern.** When one element should look like another (for example a link styled as a button), add `variant` and `size` props on the wrapper and reuse the relevant CVA output—for example a shared `buttonVariants` function from the underlying `ui/button.tsx`. Apply those classes with `cn()` **only when `variant` is set**, so the default remains a plain link or semantic element.

**Example.** Prefer a single component:

```tsx
<FLink variant="outline" href="/login">Log in</FLink>
```

instead of nesting:

```tsx
<FButton asChild>
  <FLink href="/login">Log in</FLink>
</FButton>
```

**Why.** `asChild` merges props onto a single child via Radix `Slot`, which requires `React.Children.only`. Wrappers such as `FButton` intentionally render multiple sibling nodes (icon, label, children, loading spinner), which breaks that contract and can crash at runtime. Sharing `buttonVariants` through props avoids `Slot` entirely.

See the engineering decision record in [`docs/engineering/decisions.md`](./decisions.md) (entry: "Replace asChild with variant styling").

---

### Where services live

Browser services live in `src/lib/client/<domain>/`, organized by domain (e.g. `src/lib/client/auth/`, `src/lib/client/profile/`). Each service file exports one function and uses the `_browser` suffix in both file and function name.

Pure logic shared between client and server lives in `src/lib/shared/<domain>/` — anything that runs in both environments (validation schemas, domain checks, formatters). No Supabase clients, no React, no `next/*` imports.

Server-only helpers (request parsing, error-to-status mapping, Supabase server clients) live in `src/lib/server/<area>/`.

Use **snake_case** file names and **camelCase** exported function names. Example structure:

```
src/lib/
  client/
    auth/
      perform_sign_in_browser.ts        # exports performSignInBrowser
      perform_sign_in_browser.test.ts
  shared/
    auth/
      user_is_anonymous.ts              # pure helper, no client
  server/
    nextjs/
      parse_json_body.ts
```

**Import aliases**: `@client/*` for client code, `@shared/*` for shared code, `@server/*` for server code.

---

## Internationalization (i18n)

The app uses [`next-intl`](https://next-intl.dev/) with URL-based locale routing (`/bg/...`, `/en/...`). Bulgarian is the default locale; English is the second supported language.

### File layout

| File | Location | Responsibility |
|------|----------|----------------|
| Locale config | `src/lib/shared/i18n/config.ts` | `locales`, `defaultLocale`, `Locale` type (shared between server and client) |
| Request config | `src/lib/server/i18n/request.ts` | `getRequestConfig` — server-only, loads messages per locale |
| Translation files | `src/lib/server/i18n/messages/{bg,en}.json` | All translatable strings, organized by namespace |
| LanguageSwitcher | `src/lib/client/i18n/LanguageSwitcher.tsx` | Client component for switching locale |
| Zod error map | `src/lib/shared/zod/zod-error-map.ts` | Global `z.config()` that maps Zod issue codes to `validation.*` translation keys |

### Using translations

- **Client components** — `useTranslations(namespace)` from `next-intl`:

  ```tsx
  const t = useTranslations("auth.login");
  return <h1>{t("title")}</h1>;
  ```

- **Server components** — `getTranslations` from `next-intl/server`:

  ```tsx
  const t = await getTranslations({ locale, namespace: "metadata" });
  ```

- **Current locale** — `useLocale()` from `next-intl` (client) or from `params.locale` (server).

### Adding a new translatable string

1. Add the key to **both** `en.json` and `bg.json` under the appropriate namespace.
2. Use `t("key")` in the component.

### Translation namespaces

Messages are organized into nested namespaces: `metadata`, `common`, `home`, `auth.login`, `auth.register`, `auth.banners`, `auth.fields`, `profile`, `profile.avatar`, `validation`. Add new namespaces as features grow.

### Locale-aware routes

`getRouteHref` and `goToRoute` from `@shared/routes` (defined in `src/lib/shared/routes.ts`) require a `locale` parameter:

```ts
getRouteHref({ route: "profile", locale });
goToRoute(router, { route: "login", locale });
```

### Zod validation messages

A global error map (`src/lib/shared/zod/zod-error-map.ts`) maps Zod issue codes to `validation.*` translation keys. `FormMessage` in `src/components/ui/form.tsx` translates any error starting with `validation.*` via `useTranslations()`.

- **Most schemas need no custom error messages** — the global map covers `required`, `minLength`, `emailInvalid`, `invalidType`, etc.
- **Per-schema overrides** take priority when the generic message is not specific enough (e.g. avatar upload refinements use `"validation.avatarNotImage"`).
- See [CODING_STANDARDS_CROSS_CUTTING.md § Zod](./CODING_STANDARDS_CROSS_CUTTING.md#zod) for the full error map details.

### Adding a new locale

1. Add the locale code to the `locales` array in `config.ts`.
2. Create a new `{locale}.json` in `src/lib/server/i18n/messages/`.
3. Add a static import entry in `request.ts` (Turbopack requires explicit static imports per locale).

---

### Naming

- **Components** – **PascalCase** names (e.g. `LoginForm`). Files use **kebab-case** (e.g. `login-form.tsx`).
- **Services** – **camelCase** functions; file names in **snake_case** (e.g. `performLogin` in `login_handler_browser.ts`).

---

### Dependency injection

Pass **Supabase browser clients** and similar dependencies **into** service functions from the component (or hook), rather than importing hidden singletons inside the service. This keeps services testable and mirrors the backend pattern of injecting clients at the call site.

---

### Consuming our HTTP APIs

Treat response payloads as **`unknown`** until validated. When an endpoint returns an entity defined in `src/lib/shared/domain/`, use the matching **`*FromApi`** function (e.g. `profileFromApi`, `authUserFromApi` from `*_api.ts`) to get a **domain instance** (with `Date` fields parsed, etc.). That keeps the client aligned with [API models](./CODING_STANDARDS_BACK_END.md#api-models-for-http-responses) on the server.

---

### Errors and service results

Follow [CODING_STANDARDS_CROSS_CUTTING.md § Errors](./CODING_STANDARDS_CROSS_CUTTING.md#errors-high-level): parameter validation may throw; expected auth or UX failures may use a **returned union**; **best-effort** side steps may swallow errors. Pick one approach per function and keep it consistent within that module.

---

### Data flow

```mermaid
flowchart LR
    User[User] --> Component[Component]
    Component -->|calls| Service[Service]
    Service -->|API/DB| External[External]
    Service -->|returns| Component
    Component -->|renders| User
```

1. User triggers an action (e.g. submits login form)
2. Component handler calls a service with the necessary inputs
3. Service orchestrates the flow, calls APIs, returns a result
4. Component handles the result: updates UI state, shows toast, navigates, or displays error

---

### Example: a form-submit flow

A typical "user fills a form and submits" flow has three pieces. The example below uses a generic `submitOrder` flow; substitute your own domain.

**Component** (`order-form.tsx`):

```tsx
"use client";

const supabase = createSupabaseBrowserClient();

export function OrderForm() {
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(data: OrderFormData) {
    setSubmitting(true);
    const result = await submitOrderBrowser({ data, supabase });
    setSubmitting(false);

    if (!result.success) {
      setError(result.error);
      return;
    }
    toast.success(t("orderPlaced"));
    router.push(getRouteHref({ route: "orders", locale }));
  }

  // ...render fields, button, error div
}
```

The component renders, wires the submit handler, displays loading and error state, navigates on success. No business logic.

**Service** (`submit_order_browser.ts`):

```ts
type SubmitOrderResult =
  | { success: true; orderId: string }
  | { success: false; error: string };

export async function submitOrderBrowser(parameters: {
  data: OrderFormData;
  supabase: SupabaseBrowserClient;
}): Promise<SubmitOrderResult> {
  validateWithSchemaOrThrow(parameters, submitOrderBrowserParametersSchema, "Invalid parameters");
  const { data } = parameters;

  const response = await apiClient.post("/api/orders", data);
  if (response.status >= 400) {
    return { success: false, error: response.data.error ?? "Order failed" };
  }
  return { success: true, orderId: response.data.orderId };
}
```

The service orchestrates the call, validates inputs, returns a discriminated union. No React. Unit-testable with a mocked `apiClient`.

**Tests**: co-located `submit_order_browser.test.ts`. Mock `apiClient`, assert that the service returns the correct discriminated-union shape for success, validation failure, and HTTP error responses.

---

### When to extract to a service

Extract business logic to a service when:

- A component's event handler has more than a few lines of orchestration
- The logic involves multiple API calls or external systems
- The logic would benefit from unit tests without rendering
- The same logic might be reused (e.g. from another component or API route)

Keep logic in the component when:

- It is purely UI-related (e.g. "show error div when error is set")
- It is a simple one-liner (e.g. `toast.success("Done")`)

---

### Tests

Co-locate **service** tests with implementation. For **component** tests (delegation, structure, mocked services), follow [TESTING_PHILOSOPHY.md](./TESTING_PHILOSOPHY.md).

---

## References

- [CODING_STANDARDS_CROSS_CUTTING.md](./CODING_STANDARDS_CROSS_CUTTING.md) – Shared Zod, boundaries, imports, parameters, errors, tests
- [CODING_STANDARDS_BACK_END.md](./CODING_STANDARDS_BACK_END.md) – Backend API layer (Route, Controller, Service, Repository)
- [TESTING_PHILOSOPHY.md](./TESTING_PHILOSOPHY.md) – Testing approach for components and services
