# FinSpect PRD v0.2 — working product scope

This document defines the current FinSpect MVP scope. [ADR 0002](adr/0002-synthetic-mvp-scope.md) resolves conflicts with the later Understand-stage proposals. Product discovery and external release approval remain pending.
## Problem
Users cannot easily audit complex bank and card statements for recurring spend, price drift, duplicates, post-cancellation debits and promised refunds. Statement-only evidence cannot confirm subjective intent or contract terms.
## Target
Indian salaried users and freelancers with recurring digital subscriptions. Interviews still required; do not invent results.
## Jobs to be done
- Import a supported file or synthetic sample in under one minute.
- See normalized recurring merchants and explainable anomalies.
- Inspect raw source reference and rule justification without false fraud claims.
- Track user-supplied cancellation/refund evidence and verify after subsequent imports.
## P0 — current MVP
Five invented CSV profiles, cautious merchant normalization, recurring/price/possible-duplicate rules, synthetic sample mode, source-row evidence, privacy-safe logs and automated synthetic tests. Private import is opt-in on loopback. No issuer compatibility is claimed.
## P1
Two synthetic text-based PDF parser prototypes (no issuer-verified profile, scanned/OCR, or generic PDF support), durable local case history, rule settings, export, monitoring. Issuer format validation remains pending. The case workflow is implemented locally in this MVP using browser IndexedDB for decisions and user-entered terms; cross-import matching is digest-based and can be ambiguous when source rows are identical.

The P1 findings export is implemented as client-side CSV, JSON, and Markdown downloads with source evidence. CSV cells are formula-safe; JSON and Markdown preserve exact money text and keep potential impact separate from user-recorded recoveries. Reports exclude raw descriptions and account identifiers. A local recovery ledger records user-attested recovered credit amounts separately from potential impact.
## Candidate extensions — verification gated
Broader merchant/payment-rail identity, separate same-merchant subscriptions, rule/checklist exchange, and bank-named CSV/PDF profiles are proposed work. Explicit generic mapping and combined local audits are implemented with the limits below. Bank-named profiles require the format gate in ADR 0002 before a compatibility claim. The 60-case catalog and issuer-specific quality gates are proposed evaluation work, not completed MVP acceptance results.
## Out of scope
Live bank-feed integrations, automatic cancellations, general budgeting app, universal PDFs, scanned/OCR statements, bank-level fraud or legal adjudication. “Current statement import” means the user selects a downloaded file for local processing; it does not mean continuous account synchronization.
## Success thresholds (proposed)
CSV extraction ≥99% valid rows; 100% accepted amount exactness; merchant accuracy ≥95%; anomaly precision ≥90%, recall ≥85% on held-out labels; every finding with source evidence; 5,000-row benchmark ≤5s on stated machine. Report observed rather than assumed results.
## Open questions
Exact bank formats, consent workflow, trial records, paid/free hosting, official competition deadline.

## Understand-stage comparison — 2026-12-05

The newer `docs/01-understand/01-` through `08-` files propose a broader product than this PRD's synthetic MVP. ADR 0002 resolves the priority conflict. Their bank header examples are hypotheses, not verified issuer specifications. Bank-style fixtures remain synthetic until format samples are independently verified.

| Proposed capability | Current state | Next acceptance gate |
| --- | --- | --- |
| Synthetic CSV and sample audit | Five invented profiles; preamble lines and quoted multiline fields now parse. | Expand malformed-row reasons and format regression coverage. |
| Bank-specific CSV profiles and generic column mapping | Explicit local generic CSV mapping is implemented for UTF-8 comma, semicolon and tab layouts. No bank profile is verified or named as supported. | Validate consented issuer formats before adding versioned bank profiles; test broader mapping edge cases. |
| Multi-file combined audit | Local API/UI now combine up to ten CSV/PDF prototype inputs in one audit, show statement numbers and suppress identical/reference-backed overlaps. | Handle blank-reference overlap ambiguity and independently evaluate false suppression. |
| Merchant and payment-rail identity | Small exact alias map and processor exclusion only. | Preserve distinct sub-merchants and plans; add user aliases. |
| Recurrence and anomaly rules | Weekly, monthly, quarterly, semi-annual, annual, price drift, duplicate, and user-term rules exist. | Add plan separation, FX/utility guards, linked refunds and promo candidate rule. |
| Investigation and export | Browser case history, recovery ledger, findings CSV/JSON/Markdown reports, versioned price-rule profile import/export, and active-audit wipe exist. | Add a defensible future-impact estimate and a reusable review checklist. |
| Local security | Loopback binding, bounded input, bearer audit token, no-store responses and local-mode Host/Origin/Fetch Metadata checks exist; Compose web server has CSP. | Review browser/proxy behavior, add explicit anti-CSRF token if needed, and complete authorization/security tests. |
| Quality and discovery | Designed synthetic scenarios and 5,000-row benchmark recorded. | Reconcile 60/64 edge-case catalogs, independent holdout, resource checks and interviews. |
| Bank PDF support | Two synthetic text prototypes only. | Verify issuer layouts and require preview/reconciliation. |

`datasets/synthetic/bank-style-preamble.csv` is invented and exercises the current synthetic header, preamble and multiline parser. It does not establish compatibility with any bank.
