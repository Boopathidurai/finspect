# FinSpect architecture v0.1 — proposed, not implemented

## Overview
React/Vite UI → Spring Boot REST API → independent Java financial engine. Optional H2 persistence for local investigation cases. All public-demo inputs synthetic. In private local mode, API and engine run on the user's own machine. Browser uploads are **not** local-only when the API is remotely hosted.

```mermaid
flowchart TD
    U[React web app] --> A[Spring Boot API]
    A --> V[File validation and format detection]
    V --> P[CSV / supported PDF adapters]
    P --> N[Canonical transaction normalization]
    N --> M[Merchant resolution]
    M --> R[Recurring cycle detection]
    R --> X[Anomaly rules]
    X --> E[Evidence backed findings]
    E --> U
    A --> C[(Optional local case database)]
    A --> O[Metrics / health / safe logs]
```

## Dependencies
- `backend/engine` must not import Spring, JPA, HTTP or DB types.
- `backend/api` depends on the engine via Maven.
- `frontend/web` communicates only via versioned API and typed contracts.

## Proposed canonical domain
`Transaction`: id, source import/row, account pseudonym, posted/transaction date, currency, `BigDecimal amount`, direction, raw merchant description (ephemeral or explicitly user saved), normalized merchant, payment channel, reference digest, balance if available.

`RecurrenceSeries`: id, account scope, normalized merchant and subscription discriminator, cadence, confidence, transaction references.

`Finding`: id, rule id/version, anomaly type, status (POTENTIAL/REVIEWED/CONFIRMED/DISMISSED/RESOLVED), source transaction ids, evidence, explanation, money impact type, warnings.

`InvestigationCase`: finding id, user-entered evidence and dated actions, expected refund/cancellation terms if provided, verification status.

## Rule set
- LR-001 recurrence: monthly calendar-aware (±5 days initially), weekly ±2, ≥3 observations for high confidence.
- LR-002 price drift: latest vs median of 3 comparable prior amounts; >5% AND ≥₹10 by default, configurable, same currency.
- LR-003 likely duplicate debit: distinct debits, same account/subscription, equal amount, within supported time granularity, no matching reversal; must distinguish overlap imports.
- LR-004 post-cancellation billing: needs user-provided effective cancellation date and later debit.
- LR-005 missing refund: needs user-provided promise/due date and statement coverage after due date; support partial refunds.

## Proposed endpoints
`POST /api/v1/audits/sample`, `POST /api/v1/audits/import`, `GET /api/v1/audits/{id}`, `GET /api/v1/audits/{id}/findings`, `PATCH /api/v1/findings/{id}`, `GET /api/v1/health` (or Actuator health under controlled exposure).
API response must distinguish accepted/partially accepted/rejected imports, warnings, line refs and coverage range.

## Deployment
- Public demo: synthetic only; deploy web/API if safe and available.
- Local private release: Docker Compose with web/API and optional data store; document safe bind address and storage cleanup.
- CI: engine/api tests, web build, end-to-end synthetic sample audit, dependency scan; nightly fixture regression.

## Explicitly excluded from MVP
Bank account connectivity, scraping/reading consumer emails, automatic payments/cancellation, universal PDF/OCR support, fraud determinations and guaranteed refunds.
