# ADR 0001 FinSpect MVP boundaries

Status: implemented locally, pending release review.

## Repository

Use a single repository with a Maven reactor for Java modules and a separate npm build. This keeps product, contracts and evidence reviewable together.

## Engine

Keep ingestion, canonical transaction types and rule evaluation in plain Java. The API owns HTTP, access control, lifetime and aggregation metrics. Tests can evaluate decimal arithmetic without starting a server.

## Statement privacy

Default to synthetic data. Require an explicit configuration switch and a loopback binding for private CSV ingestion. Accept the byte stream with a size limit, validate encoding and headers, and hold only parsed statements in bounded audit state.

## Storage

Use short-lived process memory and opaque per-audit credentials for the MVP. Persisting cases across restarts requires a separate retention, encryption and access-control decision.

## Decisions and evidence

Version deterministic rules and expose row references, limitations and potential amounts. Record user decisions separately. The product needs stronger evidence before reporting recovered funds.
