# 01 — Repository Inspection, Problem Evaluation & Competitor Analysis Critique

**Historical context:** This document describes an earlier workspace and calls the project LeakRadar. It is not a verified inspection of the current FinSpect repository or its present scope. Use the [current PRD](../PRD.md) and [ADR 0002](../adr/0002-synthetic-mvp-scope.md) for product commitments.

## 1. Repository & Research Document Inspection
- **Status**: `[VERIFIED]` At the time of Stage 01 execution, the working directory (`/home/bard`) contained **no pre-existing repository files, Git history, or prior research documents**.
- **Consequence**: No existing codebase, schema, or prior customer/competitor research artifacts could be audited in this session.
- **Action Required Before Stage 02**: Once these Stage 01 artifacts are committed to the actual LeakRadar repository, run a baseline verification check (`git status`, inspect any pre-existing notes/README/research docs) and reconcile any discrepancies against `evidence/01-understand/unresolved-questions.md`.

---

## 2. Critical Evaluation of the Problem Statement & Customer Hypotheses

### 2.1 Core Problem Statement
> Indian consumers and freelancers lose money to undetected recurring subscriptions, silent price creeps, duplicate charges, forgotten trials, and unreversed failed debits across fragmented bank accounts and credit cards — yet privacy-conscious users avoid existing fintech trackers that demand SMS permissions, email scraping, or continuous Account Aggregator (AA) / credential sharing.

### 2.2 Critical Assessment of Hypotheses

| Hypothesis ID | Customer Hypothesis | Critical Evaluation & Strengths | Risks / Counter-Hypotheses | Classification |
| :--- | :--- | :--- | :--- | :--- |
| **H1** | Indian consumers & freelancers experience meaningful, undetected financial leakage across UPI AutoPay, credit cards, and bank mandates. | Plausible given rapid growth of UPI AutoPay, SaaS/OTT subscriptions, and multi-card usage in urban India. Freelancers face dual personal + business SaaS sprawl (USD/INR). | **RBI e-Mandate Friction Counter-Effect**: RBI mandates pre-debit notifications (24h prior) and Additional Factor of Authentication (AFA) above ₹15,000, which may already catch some high-value renewals. Leakage may concentrate in sub-₹15,000 OTT/SaaS/app-store charges or silent price increases rather than forgotten large debits. | `[ASSUMPTION]` |
| **H2** | Privacy-conscious users reject SMS/email scrapers and AA apps, and will instead manually export and upload CSV/PDF bank statements. | Strong differentiation and zero compliance overhead (no RBI AA TSP/FIU licensing needed). Appeals to developers, security-conscious professionals, and freelancers handling sensitive client income. | **Export Friction Risk**: Indian bank portals (SBI YONO/OnlineSBI, HDFC NetBanking, ICICI iMobile/NetBanking, Axis) frequently bury CSV downloads, cap date ranges (e.g., 6 months), or default to password-protected PDFs. If import takes >3 minutes, user drop-off will be high. | `[ASSUMPTION]` |
| **H3** | Users want an audit-and-resolution workflow (tracking cancellations/disputes), not just a passive spend chart. | High value differentiator. Passive PFM dashboards suffer from "insight fatigue" (users see a chart and close the app). Turning findings into an actionable checklist with evidence makes the tool immediately useful. | Users may only run LeakRadar quarterly or annually ("episodic utility"), meaning action tracking must remain useful across infrequent sessions without requiring persistent cloud state by default. | `[ASSUMPTION]` |
| **H4** | Deterministic, explainable rules without an external LLM are sufficient to normalize messy Indian bank narrations and detect anomalies. | Guarantees privacy, zero API cost, offline execution, and predictable testing. | Indian bank narrations (especially UPI VPAs like `UPI/412345678901/DR/NETFLIXCOM/HDFC/...` or Razorpay/BillDesk/PayU aggregator prefixes like `RAZORPAY*...`, `PAYU*...`, `BDPG*...`) are notoriously inconsistent. Pure regex/dictionary rules will have a long tail of `UNKNOWN` merchants unless paired with user-assisted aliasing. | `[ASSUMPTION]` |
| **H5** | A solo developer can deliver a trustworthy MVP in 30 days using Java 21/Spring Boot + React/TypeScript. | Feasible **only if** P0 scope is ruthlessly constrained to CSV ingestion (plus strict format validation), deterministic rule-based detection, and ephemeral sessions. | Attempting full multi-bank PDF table extraction + OCR + complex ML + encrypted local DB in 30 days will compromise financial accuracy and testing discipline. | `[PROPOSED]` |

### 2.3 Refined Problem Framing
LeakRadar should position itself not as a "real-time fraud detector" or "daily budgeting app", but as a **local-first, forensic financial audit tool** that turns raw exported statements into **evidence-backed candidate findings** and a **structured resolution tracker** in under 2 minutes — without ever uploading personal financial data to a third-party server.

---

## 3. Weaknesses & Unsupported Assumptions in Competitor Analysis
*Note: `[VERIFIED]` No prior competitor analysis document was present in the workspace. The critique below evaluates common unverified claims typically made about the Indian personal finance landscape and flags what must be empirically verified.*

### 3.1 Common Competitor Categories in India
1. **SMS / Email Scraping Expense Trackers** (e.g., Axio/formerly Walnut, Spendee-style manual/SMS apps)
2. **Account Aggregator (AA)-Powered PFM Apps** (e.g., Fold, Fi Money, Jupiter)
3. **Credit Card Management Apps** (e.g., CRED)
4. **Global Open-Source / Local-First Tools** (e.g., Firefly III, Actual Budget, GnuCash)
5. **Manual Spreadsheets** (Excel / Google Sheets — the true status-quo competitor)

### 3.2 Weaknesses & Unsupported Assumptions to Guard Against
1. **"Users hate Account Aggregator (AA) because of privacy."** — `[ASSUMPTION]`
   - *Weakness*: AA is RBI-regulated, consent-based, and increasingly trusted by tech-savvy Indian users. Claiming all privacy-conscious users reject AA without interviews is unsupported. The sharper, verifiable differentiator is **zero third-party data custody & zero account linking** (especially for users who want a one-off audit without granting 1-year AA consent or sharing credit card statements, which have uneven AA coverage).
2. **"No existing Indian app detects recurring subscriptions."** — `[ASSUMPTION]`
   - *Weakness*: Several Indian banking apps, UPI apps (GPay/PhonePe Autopay hubs), and credit card portals already list active e-mandates.
   - *Where the real gap likely lives*: Cross-account visibility (seeing all mandates across 2–3 banks + 2–3 credit cards + international USD SaaS charges on cards that do NOT appear in UPI AutoPay hubs), plus detecting **price creeps**, **duplicate charges**, and **unreversed debits**. This must be validated in discovery interviews.
3. **"Open-source tools like Firefly III or Actual Budget already solve this."** — `[ASSUMPTION]`
   - *Weakness*: General-purpose double-entry ledgers require high setup effort and lack Indian bank statement profiles (SBI/HDFC/ICICI/Axis CSV quirks, UPI/NACH/IMPS narration parsing) and automated leakage/anomaly auditing out of the box.
4. **"Excel is too hard, so users will switch."** — `[ASSUMPTION]`
   - *Weakness*: Freelancers and accountants already use Excel/Sheets for tax prep. LeakRadar must beat a 15-minute pivot table by automating messy narration normalization, calendar-aware recurrence matching, and cross-statement deduplication.
5. **Lack of Empirical Pricing / Feature Verification** — `[OPEN QUESTION]`
   - Before citing any competitor's exact current feature set, pricing, or AA/credit-card coverage in external competition docs, each competitor's live product (as of late 2026) must be manually verified and cited with date-stamped screenshots/notes.
