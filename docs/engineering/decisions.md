# Engineering Decisions

This log captures engineering decisions as actionable rules. AI agents read this file during building to avoid repeating past mistakes.

Each entry is a short rule with context. Grouped by domain.

---

## Component Patterns

- **Don't use `asChild` on f_ui wrappers** — Radix `Slot` requires exactly one child, which breaks multi-element wrappers like `FButton` (icon, label, children, loading spinner). Use variant props instead (e.g. `FLink variant="outline"`). (2026-04-12)
- **Use `useSignals()` hook, not `withSignals` HOC** — The HOC adds naming indirection (`FooInner`/`Foo`), complicates testing with module-evaluation-time assertions, and wraps a single hook call for no benefit. Call `useSignals()` directly in each component. (2026-04-12)
- **Don't create thin wrappers around f_ui wrappers** — Just use the f_ui component with layout at the call site. Example: `loading.tsx` uses `FSpinner` directly with centering classes instead of a `Loader` wrapper component. (2026-04-12)

## Database & Auth

*(No entries yet)*

## Testing

*(No entries yet)*

## API & Integration

*(No entries yet)*
