# ADR 0002 — Synthetic MVP and issuer-format gate

Status: working scope decision, 2026-12-05. External release review remains pending.

## Context

The original FinSpect PRD and ADR 0001 define a synthetic-format MVP. Later Understand-stage documents 03–08 propose SBI, HDFC, ICICI and Axis parsers as P0, despite describing their header examples as assumptions. No verified issuer specification or consented structural sample is recorded. The user requested realistic synthetic samples; these support development but cannot establish issuer compatibility.

## Decision

The current P0 is the synthetic, local-first audit in the PRD: five invented CSV profiles, sample mode, deterministic evidence-backed rules and privacy limits. The two pipe-delimited PDF layouts remain synthetic local prototypes. A constrained columnar text-table PDF profile is also available for opt-in local imports, but it assumes INR, is not issuer-verified, and does not establish bank-level PDF support. Bank-named CSV/PDF support is a *candidate extension*, not an accepted or completed MVP feature. Generic column mapping, broader merchant identity and multi-file audits remain backlog items until specified and tested. The proposed 60-case and issuer-specific quality targets in Understand-stage documents are research gates for that extension, not measured achievements or current release claims.

## Gate for any bank-named profile

1. Obtain consented, structural format evidence for the exact bank product and export version. Keep personal statements outside the public repository.
2. Specify header/preamble/footer, encoding, delimiter, dates, debit/credit and balance rules, with explicit unsupported variants.
3. Add only synthetic fixtures derived from the verified structure, row-level reconciliation and negative cases.
4. Review parser security, false merges and release wording before naming the issuer in the UI or README.

The PRD is the source of truth for current scope. Understand-stage files 03–08 retain their proposals and test ideas but defer to this decision where their P0 labels conflict.
