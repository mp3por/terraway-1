# TerraWay — Product Requirements Document

**Last updated**: 2026-05-03
**Status**: rough-draft



## Vision

TerraWay is an internal platform for **gas and energy traders** that replaces the current Excel-based workflow as the source of truth for daily trades, balancing, pricing, and monthly financial reporting.

Today, trading and financial data live in two separate Excel files. Traders enter deals, quantities, prices, and balances in one file; finance later copies and adjusts the same data in another file using final prices and aggregated figures. The result is duplicated effort, hidden formulas, unclear ownership, and limited visibility into profit, balance exposure, and contract performance.

TerraWay centralises trades, contracts, indices, and balancing into a single system. Traders enter or import trades; the system calculates daily balances, prices, values, and margins automatically; finance and management consume final monthly reports without rebuilding the data manually.

**v1 focuses on daily gas trading.** A later expansion may extend the model to electricity, where balancing happens hourly rather than daily.

## Goals

Each goal pairs an outcome with a measurable signal. Targets marked **TBD** require a baseline measurement before a number can be committed; dependency targets (e.g. `100%`) are committed.

### G1 — Single source of truth
**Outcome:** Trades, contracts, indices, and balances live in one system used by trading, finance, and management.
**Measure:** % of the monthly trading view and monthly finance view produced directly from the platform (vs hand-rebuilt in Excel).
**Target:** 100% at v1 launch.

### G2 — Eliminate the trading → finance recopy
**Outcome:** Finance no longer rebuilds the trading file in a separate spreadsheet at month-end. The finance view is derived from the same trades, with final prices applied in-system.
**Measure:** finance hours per month-end spent on recopying / reconciling against the trading file.
**Target:** **TBD** — need current baseline. Aspiration: ≥ 80% reduction.

### G3 — Faster monthly close
**Outcome:** Finance can produce invoice-ready, reportable numbers shortly after the month's last gas day, without rebuilding rows.
**Measure:** elapsed time from end of last gas day to "finance numbers ready for invoicing & reporting".
**Target:** **TBD** — need current baseline (days). Aspiration: same or next business day.

### G4 — Automatic valuation & balancing
**Outcome:** Trade value, daily balance, and balancing settlement are computed by the system, not by hand-edited Excel formulas.
**Measure:** number of manual formula edits / overrides in the monthly trading view.
**Target:** 0 manual formula edits in the standard flow. Manual override is allowed only via a documented correction path with audit trail.

### G5 — Estimated → final price hand-off without surprises
**Outcome:** When finance replaces estimated prices with finals, all dependent values (trade value, daily balance value, monthly totals) re-flow automatically.
**Measure:** % of finalised trades where downstream values are recomputed by the system without trader/finance manual recalculation.
**Target:** 100%.

### G6 — Management visibility without pivot tables
**Outcome:** Turnover, profit, margin, balancing cost, and performance by customer / supplier / contract / period are visible in a dashboard.
**Measure:** management requests for ad-hoc Excel reports per month; dashboard usage.
**Target:** **TBD** — need current ad-hoc-request baseline. Aspiration: ≥ 80% reduction.

### G7 — Auditability
**Outcome:** Every trade and every price change is attributable and reviewable.
**Measure:** % of trades and price changes with a complete audit record (who, when, before/after).
**Target:** 100%.

## Users & Roles

| Role | Description | Primary actions |
|------|-------------|-----------------|
| **Trader** | Books gas deals across exchanges, customer systems, phone, email, and bilateral negotiation. | Enter or import daily purchases & sales; monitor daily balance and forecasted P&L; correct estimated prices when finals arrive. |
| **Finance** | Owns monthly financial closing, invoicing, and reporting. | Validate final prices; aggregate trades into financial lines; produce monthly turnover/profit/margin reports; prepare invoice-ready values. |
| **Management** | Oversees commercial performance and risk. | Consume dashboards: turnover, profit, margin, balancing costs, performance by customer / supplier / contract / period. |

## Domain Model

The core entities the platform manages:

- **Counterparty** — a supplier, customer, or exchange.
- **Contract** — defines a counterparty, validity period, pricing formula, quantity rules (base / additional / fixed daily), premium or discount, and relevant indices.
- **Trade** — a single buy or sell record. Fields: trade date, delivery gas day, side (buy/sell), counterparty, quantity (MWh), price (EUR/MWh), value, source, status.
- **Gas Day** — a delivery period running **07:00 to 07:00 Bulgarian time**. Groups all trades for that delivery period and exposes total purchases, total sales, and net balance.
- **Price Index** — values such as TTF, GHB, day-ahead prices, daily averages; flagged as estimated or final.
- **Balance** — the daily imbalance per gas day: direction (excess / shortage), balancing price, value, optional explanation.
- **Financial Report** — monthly aggregation by customer, supplier, contract, and index.

## Business Rules

### Trade & balance

- **Trade value** = quantity × price.
- **Net daily balance** = total purchased quantity − total sold quantity, computed per gas day.
- **Excess** (purchases > sales) and **shortage** (sales > purchases) are both settled at **balancing prices**, which are typically worse than commercial prices.
- For each gas day, total purchased should match total sold; the difference is the balance settled above.
- Most trading is **day-ahead**: trades are agreed today for delivery during the next gas day.

### Pricing

- Customer prices commonly use **index + premium**.
- Supplier prices commonly use **index − discount**.
- Supported pricing formulas: fixed price, index ± premium/discount, average of two indices, tiered quantity pricing (base quantity at one price, additional quantity at another), fixed daily quantity with variable price.
- Trade value, quantity, and price calculations follow rounding rules **(TBD — to be confirmed)**.

### Price lifecycle

- **Estimated** — used during the trading month when index/exchange prices are not yet known.
- **Confirmed** — supplier/customer-confirmed value (where applicable).
- **Final** — used by finance for monthly reporting and invoicing.
- Traders enter estimated prices; finance replaces them with finals at month close.

### Aggregation

- Multiple intraday trades with the same counterparty within one gas day may need to be aggregated into a single financial line — exact rules **TBD**.

## Scope

### v1 / MVP — Gas trading core

- Daily trade entry (purchases & sales) by gas day, counterparty, quantity, price, source.
- Counterparty and contract management.
- Automatic calculation of value (qty × price) and daily balance (purchases − sales).
- Manual entry / correction of index prices.
- **Trading view** — monthly equivalent of the current trading Excel.
- **Finance view** — monthly equivalent of the current finance Excel, with final prices, aggregated lines, turnover, profit, efficiency.
- Excel export in a format compatible with the current trading and finance files.
- Audit history on trades and price changes.

### Next priority (post-MVP)

- API imports from exchange platforms.
- Automated index price updates.
- Profit & margin dashboards.
- Approval flow between trading and finance.

### Later

- ERP / invoicing integration.
- Forecasted P&L.
- Risk simulations.
- Deeper historical analysis.
- Extension to **electricity trading** (hourly balancing).

### Out of scope (v1)

- Electricity / hourly balancing.
- External system integrations beyond Excel export.
- Automated price ingestion.

## Feature Index

*Features will be extracted from this PRD into `docs/product/features/` as the domain firms up.*

| Feature | File | Status |
|---------|------|--------|
| Authentication & Roles | [authentication_feature.md](./features/authentication_feature.md) | stable |

Likely next extractions: `trade-entry`, `counterparty-and-contract`, `balancing`, `price-lifecycle`, `monthly-trading-view`, `monthly-finance-view`, `management-dashboard`.

## Open Questions

To validate before features are extracted:

- **Gas day** — is 07:00–07:00 Bulgarian time the rule for *all* trades, including cross-border?
- **Date semantics** — in the current Excel, does the date column represent the trade date, the delivery gas day, or a mix?
- **Balancing formulas** — exact formula for positive/negative balancing, including source and timing of balancing prices.
- **Indices** — full list in use (TTF, GHB, day-ahead, others?) and where they are sourced from.
- **Pricing formulas per contract** — each active contract's pricing rule must be documented precisely.
- **Base vs additional quantity** — how tiered quantities are split, priced, and reported.
- **Rounding** — rules for quantity, price, and value.
- **Aggregation** — when do multiple intraday trades stay separate vs collapse into one financial line?
- **Finance-only fields** — which finance-file fields are derived from the trading file vs computed only by finance?
- **"Efficiency"** — does this mean profit, margin, spread, contribution, or another KPI?
- **Invoicing** — is the finance file used directly for invoicing, or does invoicing happen elsewhere?
