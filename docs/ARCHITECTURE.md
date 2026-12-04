# FinSpect architecture

## Overview
React/Vite UI → Spring Boot REST API → independent Java financial engine. Cases live in the API's bounded in-memory store behind per-audit bearer capabilities. All public-demo inputs are synthetic. Private CSV import requires loopback binding and explicit opt-in. See [implementation limits](03-build/implementation.md) for deferred scope.

```mermaid
flowchart TD
    U[React web app] --> A[Spring Boot API]
    A --> V[File validation and format detection]
    V --> P[Synthetic CSV profiles]
    P --> N[Canonical transaction normalization]
    N --> M[Merchant resolution]
    M --> R[Recurring cycle detection]
    R --> X[Anomaly rules]
    X --> E[Evidence backed findings]
    E --> U
    A --> C[Expiring in-memory audit state]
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

## API endpoints
Versioned audit, findings, terms, case, settings and capability routes are defined in [OpenAPI](02-plan-design/openapi.yaml). Health is served at `/health` and `/actuator/health`.
API response must distinguish accepted/partially accepted/rejected imports, warnings, line refs and coverage range.

## Deployment
- Public demo: synthetic only; deploy web/API if safe and available.
- Local private release: Docker Compose with web/API and optional data store; document safe bind address and storage cleanup.
- CI: engine/api tests, web build, end-to-end synthetic sample audit, dependency scan; nightly fixture regression.

## Explicitly excluded from MVP
Bank account connectivity, scraping/reading consumer emails, automatic payments/cancellation, universal PDF/OCR support, fraud determinations and guaranteed refunds.
