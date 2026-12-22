# FinSpect architecture

## Overview

A local audit can combine up to ten explicit CSV/prototype-PDF imports. Each source and warning carries its statement number. Generic mapped CSV input remains local-only and requires explicit field choices.
React/Vite UI → Spring Boot REST API → independent Java financial engine. Account profiles, salted password hashes, and account-scoped parsed analysis history persist in file-backed H2; live login sessions, recovery codes, and active audit state remain in API memory. Saved history snapshots contain normalized merchants, transaction dates and amounts, findings, and review statuses; uploaded files and raw descriptions are not retained in H2. Case decisions and user-entered cancellation/refund terms persist in browser IndexedDB as case fields plus opaque SHA-256 digests. All public-demo inputs are synthetic. Private CSV/PDF import requires loopback binding and explicit opt-in. PDF includes two synthetic prototypes and a constrained columnar text-table profile; none are verified issuer formats. See [implementation limits](03-build/implementation.md) for deferred scope.

```mermaid
flowchart TD
    U[React web app] --> A[Spring Boot API]
    A --> V[File validation and format detection]
    V --> P[CSV profiles or constrained synthetic PDF prototypes]
    P --> N[Canonical transaction normalization]
    N --> M[Merchant resolution]
    M --> R[Recurring cycle detection]
    R --> X[Anomaly rules]
    X --> E[Evidence backed findings]
    E --> U
    A --> DB[H2 accounts and analysis history]
    A --> C[Expiring in-memory audit state]
    U --> L[Browser IndexedDB case history]
    A --> O[Metrics / health / safe logs]
```

## Dependencies
- `backend/engine` must not import Spring, JPA, HTTP or DB types.
- `backend/api` depends on the engine via Maven.
- `backend/api` stores account records in H2 and keeps sessions, reset challenges, and audit data in memory.
- `frontend/web` communicates only via versioned API and typed contracts.

## Proposed canonical domain
`Transaction`: id, source import/row, account pseudonym, posted/transaction date, currency, `BigDecimal amount`, direction, raw merchant description (ephemeral or explicitly user saved), normalized merchant, payment channel, reference digest, balance if available.

`RecurrenceSeries`: id, account scope, normalized merchant and subscription discriminator, cadence, confidence, transaction references.

`Finding`: id, rule id/version, anomaly type, status (POTENTIAL/REVIEWED/CONFIRMED/LEGITIMATE/UNRESOLVED/DISMISSED/RESOLVED), source transaction ids, evidence, explanation, money impact type, warnings.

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

## Privacy and document boundaries

- CSV/PDF request bytes are parsed in memory and not written to disk. Parsed canonical rows are kept only in the bounded API audit memory (up to 30 minutes) for the active review. PDFBox uses memory-only caching; PDF input is capped at 1 MiB, 10 pages, and 250,000 extracted characters.
- Browser IndexedDB stores review status, user-entered cancellation/refund terms, and stable pseudonymous SHA-256 digests used to reconnect matching records on later imports. A digest is a matching key, not an anonymization guarantee. The store does not contain raw files, merchant descriptions, account identifiers, or UPI IDs. The UI offers local case-history deletion.
- The optional folder watcher sends CSVs only to a loopback API and emits aggregate finding counts/rule IDs without writing a log.
- PDF accepts two synthetic line-oriented prototypes and a constrained columnar text-table profile; none are verified issuer formats. The columnar profile assumes INR and combines wrapped descriptions. Scanned/OCR and encrypted PDFs remain unsupported.

## Explicitly excluded from MVP
Bank account connectivity, scraping/reading consumer emails, automatic payments/cancellation, universal PDF/OCR support, fraud determinations and guaranteed refunds.
