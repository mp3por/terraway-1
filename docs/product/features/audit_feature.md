# Audit

**Maturity**: rough-draft
**Last updated**: 2026-04-01

## Related Features
- All features that produce mutations

## Specs & Plans
- *None yet*

## Decisions
- *None yet*

## Open Questions
- *None yet*

---

## Requirements

### Audit Logging

All system mutations must log:

- Actor ID (or SYSTEM user)
- Entity type
- Entity ID
- Before state
- After state
- Timestamp

### SYSTEM Actor

System-generated actions recorded under dedicated SYSTEM actor.

---
