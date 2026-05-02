# Marketplace

**Maturity**: rough-draft
**Last updated**: 2026-04-01

## Related Features
- [Ordering](./ordering_feature.md) — basket and checkout consume catalog data
- [Payments](./payment_feature.md) — pricing display
- [Ratings](./ratings_feature.md) — store/product ratings shown in discovery

## Specs & Plans
- *None yet*

## Decisions
- *None yet*

## Open Questions
- *None yet*

---

## Requirements

### Store Structure

- Merchants may have multiple stores
- Stores represent physical pickup locations
- Products belong to exactly one store

### Anonymous Browsing

Users may browse without registration:

- View stores and offers
- Apply filters
- View prices and pickup windows
- View store details

Registration required for ordering and account features.

### Store Detail Page

Displays:

- Store name and address
- Operating hours
- Rating
- Daily products

Products displayed in two sections:

1. **Filtered Products**
2. **Other Products**

Filtered section always appears first.

### Display Modes

- List view (store cards)
- Map view (store pins)

Device location permission required for distance sorting.

### Filters

- Available now / all stores
- In stock only / all
- Food type (multi-select)
- Diet type (multi-select)
- Allergens (multi-select)
- Pickup time window

### Sorting

- Distance (default)
- Price
- Rating

Ratings shown regardless of review count.

### Product Availability & Pickup Logic

Each product defines:

- Day of week
- Pickup start hour
- Pickup end hour
- Daily quantity
- Environmental metrics

Rules:

- One pickup window per product per day
- Quantities reset daily per store timezone
- Merchants may modify quantities and pickup windows anytime
- Changes propagate to existing orders
- If quantity reaches zero, product marked **Sold Out**

Users may purchase:

- Before pickup start
- During pickup window
- Until pickup window ends

---
