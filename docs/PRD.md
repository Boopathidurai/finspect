# FinSpect PRD v0.1 — proposal
## Problem
Users cannot easily audit complex bank and card statements for recurring spend, price drift, duplicates, post-cancellation debits and promised refunds. Statement-only evidence cannot confirm subjective intent or contract terms.
## Target
Indian salaried users and freelancers with recurring digital subscriptions. Interviews still required; do not invent results.
## Jobs to be done
- Import a supported file or synthetic sample in under one minute.
- See normalized recurring merchants and explainable anomalies.
- Inspect raw source reference and rule justification without false fraud claims.
- Track user-supplied cancellation/refund evidence and verify after subsequent imports.
## P0
Five synthetic CSV format profiles, merchant normalization, recurring/price/duplicate rules, sample mode, evidence drilldown, privacy-safe logs, automated tests.
## P1
Two verified text-based PDF profiles, cancellation/refund workflow, rule settings, export, monitoring.
## Out of scope
Real-time integrations, automatic cancellations, general budgeting app, universal PDFs, scanned/OCR statements, bank-level fraud or legal adjudication.
## Success thresholds (proposed)
CSV extraction ≥99% valid rows; 100% accepted amount exactness; merchant accuracy ≥95%; anomaly precision ≥90%, recall ≥85% on held-out labels; every finding with source evidence; 5,000-row benchmark ≤5s on stated machine. Report observed rather than assumed results.
## Open questions
Exact bank formats, consent workflow, trial records, paid/free hosting, official competition deadline.
