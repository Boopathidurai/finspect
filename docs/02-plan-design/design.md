# MVP design decisions

See the [MVP boundaries ADR](../adr/0001-mvp-boundaries.md) for context and trade-offs.

| Decision | Rationale | Consequence |
| --- | --- | --- |
| Monorepo with separate npm build | One review surface and clear module ownership | Maven builds engine before API. |
| Plain Java engine | Reproducible financial rules without HTTP or database | Parser and evaluation can be run directly. |
| Synthetic sample by default | Public demo avoids consumer statement intake | Private CSV requires explicit local configuration and loopback. |
| Short-lived memory store | Reduce retention and eliminate database requirements | Audit tokens and case decisions are lost after expiry, eviction or restart. |
| Deterministic rules | Stable reviewable explanations | Unresolved processor descriptors are excluded, and review status is user-supplied. |

Canonical transaction fields are source ID, source row, posting date, account scope, normalized merchant, ambiguity flag, ISO currency, unsigned exact amount, direction and reference. Recurrence reports merchant, cadence, evidence and confidence. Findings carry a versioned rule, potential amount as a decimal string and source references. Case statuses are potential (initial), reviewed, confirmed, dismissed and resolved (explicit user decisions). Rule changes preserve decisions only for unchanged findings. Resolved is a workflow status and carries no verified recovery amount.

## Data flow and misuse

Browser → same-origin API → bounded CSV/PDF parser → stateless rules → in-memory audit → browser. The bearer capability comes back only on creation. Keep it out of URLs, local storage and logs. The API rejects hosted uploads by default. An attacker can consume demo capacity and evict earlier audits. Deployment requires additional edge rate limiting and HTTPS. PDFBox is used only by the loopback/local-import path with memory-only caching and strict byte/page/text limits; its two supported layouts are synthetic prototypes, not issuer formats. Formulas in descriptions are text in React and there is no spreadsheet export. Aggregate metrics have only fixed labels.

## Screen map

Home → synthetic sample or opt-in local CSV/text-PDF import → coverage, warnings, recurring patterns and a searchable debit/credit register → filtered potential findings with source evidence → case desk and user decisions → cancellation/refund terms, verified-recovery ledger, settings/privacy, export and automation guide. PDF layouts remain synthetic prototypes. Keyboard interaction uses native controls.

## Local backlog

| Order | Work | Dependency | Acceptance example | Estimate |
| --- | --- | --- | --- | --- |
| 1 | Five synthetic adapters and exact amounts | Profiles | All five parse and invalid rows get numbered errors | 2 days |
| 2 | Merchant resolution and rules | Canonical input | Month-end and reversal scenarios pass | 3 days |
| 3 | API and single-origin UI | Rules | Load example, show evidence, record review | 3 days |
| 4 | Validate multiple scenarios per class | Labeled holdout | Publish class-level confusion matrices | 2 days |
| 5 | Release and operations | Runtime verification | Clean startup, health and independent deploy authorization | 2 days |
