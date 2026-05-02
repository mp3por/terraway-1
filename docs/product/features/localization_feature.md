# Localization

**Maturity**: rough-draft
**Last updated**: 2026-04-01

## Related Features
- All user-facing features require localized strings

## Specs & Plans
- *None yet*

## Decisions
- *None yet*

## Open Questions
- *None yet*

---

## Requirements

### Supported Locales

- English (EN)
- Bulgarian (BG) — default locale

### Locale Routing

- URL-based locale routing (`/bg/...`, `/en/...`)
- Browser `Accept-Language` detection for initial locale selection
- Locale prefix always present in URLs

### Implementation Notes

- i18n framework: `next-intl`
- Translation files: `src/lib/server/i18n/messages/{bg,en}.json`
- Fonts include `latin` and `cyrillic` subsets (Geist, Geist Mono)

---
