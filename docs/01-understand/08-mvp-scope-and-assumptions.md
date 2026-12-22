# 08 — MVP Scope (P0 / P1 / P2) & Unresolved Assumptions

**Scope reconciliation (2026-12-05):** This is a historical, unapproved expansion proposal. Its P0/P1/P2 labels below are proposed priorities, not the current product commitment. The [PRD](../PRD.md) and [ADR 0002](../adr/0002-synthetic-mvp-scope.md) define the working MVP: five invented CSV layouts and synthetic-only PDF prototypes. Bank-named profiles, generic mapping and the other additions below are candidate extensions subject to verification. Realistic synthetic samples do not validate issuer compatibility.

## 1. Prioritized Requirements (30-Day Solo Delivery Budget)

### Proposed P0 expansion — not accepted as current MVP
1. **Local-First Ephemeral Runtime**:
   - Java 21 / Spring Boot modular monolith + React / TypeScript UI running locally on `127.0.0.1` with zero external API/LLM calls and zero raw data persistence by default.
   - One-click **Load Synthetic Demo Data** mode + **Wipe Session** button.
2. **CSV Statement Ingestion**:
   - Deterministic parsers for **SBI, HDFC, ICICI, Axis** CSV profiles + **Generic CSV** with interactive column mapping.
   - Preamble/footer handling, Indian comma number parsing, date disambiguation, running balance reconciliation check, and row-level error report.
   - Two-level deduplication (`DUPLICATE_IMPORT_SUPPRESSED` vs `POTENTIAL_DUPLICATE_CHARGE`).
3. **Deterministic Merchant Normalization**:
   - Payment rail extraction (UPI, NACH/ECS, Card POS/Ecom/SI, NEFT/IMPS, Bank Fees).
   - Aggregator sub-merchant extraction (Razorpay, PayU, BillDesk, Cashfree) with `AGGREGATOR_ONLY` safety guard.
   - Curated Indian & SaaS merchant alias dictionary + session-scoped user alias override.
4. **Core Deterministic Detection Engine**:
   - Calendar-aware recurring payment detection (`WEEKLY`, `MONTHLY`, `QUARTERLY`, `SEMI_ANNUAL`, `ANNUAL`) preserving separate subscriptions per merchant.
   - Potential duplicate charge detection with refund/reversal suppression.
   - Silent price increase (`POTENTIAL_PRICE_INCREASE`) detection with FX/utility noise guards.
   - Potential trial/promo conversion detection (strictly evidence-based, neutral wording).
5. **Explainable Evidence & Action Tracking**:
   - Every finding displays exact source transactions (`sourceRowNumber`, date, amount, raw narration, `ruleId`).
   - Action tracker workflow: `UNREVIEWED` -> `CONFIRMED_LEAKAGE` / `EXPECTED_EXPENSE` / `FALSE_POSITIVE` -> `ACTION_IN_PROGRESS` -> `RESOLVED` (with separate tracking of `projectedAnnualSavings` vs `confirmedRecoveredAmount`).
   - Exportable audit summary (CSV with formula-injection protection + Markdown/JSON report).
6. **Quality & Verification**:
   - Reproducible synthetic golden dataset + held-out dataset + automated tests covering all 60 edge cases and privacy assertions.

### Proposed P1 expansion — not accepted as current MVP
1. **Text-Layer PDF Ingestion (Experimental / Gated)**:
   - Support unlocked/password-provided text-layer PDFs for 1–2 major banks (e.g., HDFC/ICICI) strictly gated behind preview + running balance reconciliation.
2. **User-Editable Rule / Ignored-Merchant Ruleset Export**:
   - Allow exporting/importing *non-sensitive* user merchant aliases and ignored-merchant rules (JSON without transaction data) so episodic users don't re-classify every quarter.
3. **Post-Cancellation Regression Alerting**:
   - Allow importing a prior non-sensitive "Cancelled Subscriptions Checklist" JSON to flag `POST_CANCELLATION_CHARGE` on new statement uploads.

### Proposed P2 exploration — outside current MVP
1. **Opt-In Local Encrypted Vault**: SQLite/H2 with SQLCipher / AES-256-GCM passphrase encryption for multi-quarter longitudinal tracking.
2. **OCR Fallback for Scanned PDFs**: Strictly local (e.g., Tesseract) with mandatory human line-by-line verification UI.
3. **Freelancer Tax-Tagging & Forex Summary**: Separate business vs personal SaaS export for CA/GST prep.
4. **Desktop Packaging**: Bundled native installer (jpackage / Electron wrapper) for non-technical users.

---

## 2. Unresolved Assumptions Requiring Human Validation

| ID | Unresolved Assumption | Impact if Wrong | Risk | How to Validate (Human Action) |
| :--- | :--- | :--- | :--- | :--- |
| **UA-01** | Real-world CSV exports from SBI, HDFC, ICICI, and Axis match the hypothesized column headers and date/sign conventions in Doc 03. | Parsers fail on real user files despite passing synthetic tests. | **High** | Human sponsor inspects 1 real (strictly local, uncommitted) CSV export from each of the 4 banks and verifies header names, preamble count, date format, and Dr/Cr columns. |
| **UA-02** | Target users are willing to export CSVs (instead of PDFs) from their Indian bank portals. | High onboarding friction if banks only expose PDFs on mobile/credit card portals. | **High** | Validate during 5–10 customer discovery interviews + check current 2026 CSV availability on HDFC/ICICI/SBI/Axis credit card portals. |
| **UA-03** | Credit card statements from SBI/HDFC/ICICI/Axis are downloadable as CSV (not PDF-only). | Credit cards are a primary source of OTT/SaaS subscriptions; if CC is PDF-only, P0 misses major leakage. | **High** | Human verification on actual bank/card portals before locking Stage 02 ingestion design. |
| **UA-04** | A ±3 calendar day settlement shift tolerance and ±5% FX variance threshold strike the right balance between recall and false positives. | Either missed NACH/FX renewals or noisy alerts. | **Medium** | Calibrate thresholds against golden + held-out synthetic sets and human review of sample real patterns. |
| **UA-05** | Ephemeral-by-default (no local DB in P0) satisfies action-tracking needs across weeks (e.g., waiting 7–14 days for a bank dispute refund). | Users lose their action-tracking checklist when closing the app unless they export/re-import a checklist file. | **Medium** | Decide in Stage 02 whether P0 includes a lightweight, non-raw-data **Action Checklist JSON Export/Import** so resolution state survives restarts without persisting raw statements. |
| **UA-06** | Existing repository state & competition rubric requirements (e.g., specific Codex submission format, demo video, CI requirements). | Missing competition-specific deliverables. | **Medium** | Human sponsor confirms exact competition rubric and merges Stage 01 docs into the target Git repo. |
