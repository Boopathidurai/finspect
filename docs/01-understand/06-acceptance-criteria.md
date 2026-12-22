# 06 — Measurable Acceptance Criteria

All targets below are `[PROPOSED]` quantitative gates for the broader issuer-format proposal, not the current MVP's accepted release criteria or achieved measurements. See the [PRD](../PRD.md) and [ADR 0002](../adr/0002-synthetic-mvp-scope.md). The bank-named fixtures, independent holdout and measurements described here do not yet exist.

---

## 1. Statement Parsing Acceptance Criteria

| Metric | Target (Golden Set) | Target (Held-Out Set) | Measurement Method |
| :--- | :--- | :--- | :--- |
| **Valid Row Parse Accuracy** (date, direction, exact `BigDecimal` amount, narration) | **100.0%** across SBI, HDFC, ICICI, Axis, Generic CSV fixtures | **>= 99.5%** | Exact field-by-field comparison against ground-truth JSON |
| **Monetary Total Reconciliation** (sum of debits & credits) | **0.00 INR drift** (exact match) | **0.00 INR drift** | `BigDecimal.compareTo() == 0` |
| **Running Balance Mismatch Detection** | **100%** of injected balance breaks flagged | **100%** | Automated fault-injection test |
| **Malformed Row Handling** | **0** silent drops; **100%** of corrupt rows reported with exact line number & reason | **0** silent drops | Malformed CSV fixture suite |
| **Duplicate Import Suppression** | **100%** of overlapping re-imported rows suppressed without suppressing genuine same-day duplicate charges | **100%** | Overlapping-window upload test |

---

## 2. Merchant Normalization Acceptance Criteria

| Metric | Target (Golden Set) | Target (Held-Out Set) | Measurement Method |
| :--- | :--- | :--- | :--- |
| **Top-50 Indian & SaaS Merchant Precision** | **>= 98%** | **>= 95%** | Precision of `normalizedMerchantKey` vs ground truth |
| **Aggregator Sub-Merchant Extraction** (Razorpay, PayU, BillDesk, Cashfree) | **>= 95%** when sub-merchant token is present | **>= 90%** | Targeted aggregator test suite |
| **False Merge Rate** (two distinct merchants collapsed into one key) | **0%** on golden set | **<= 1%** | Pairwise cluster purity check |
| **Separate Subscription Preservation** (same merchant, distinct plans) | **100%** preserved as distinct series | **>= 95%** | Multi-plan same-merchant test cases |

---

## 3. Anomaly Detection & Evidence Acceptance Criteria

| Metric | Target (Golden Set) | Target (Held-Out Set) | Measurement Method |
| :--- | :--- | :--- | :--- |
| **Recurring Payment Detection F1** (monthly/quarterly/annual >= 2 cycles) | **>= 95%** | **>= 90%** | Series-level F1 vs ground-truth annotations |
| **Potential Duplicate Charge Recall / Precision** | Recall **>= 95%**, Precision **>= 90%** | Recall **>= 90%**, Precision **>= 85%** | Evaluated on positive + negative duplicate cases |
| **Silent Price Increase Detection Recall / Precision** | Recall **>= 95%**, Precision **>= 90%** | Recall **>= 90%**, Precision **>= 85%** | Evaluated on price-creep vs FX/utility negative cases |
| **Negative Case False-Positive Rate** (reversals, utilities, multi-plan, duplicate imports, CC self-payments) | **<= 5%** (and **0%** for reversed duplicates & duplicate imports) | **<= 8%** | Dedicated negative-case test suite |
| **Evidence Traceability** | **100%** of findings link to >= 1 `canonicalTransactionId`, `sourceRowNumber`, and `ruleId` | **100%** | Schema & API contract assertion |
| **Mandatory Financial Rule Compliance** | **100%** (zero "fraud" labels, zero conflation of projected vs recovered money, zero unverified trial/cancellation claims) | **100%** | Automated wording & state-machine assertions |

---

## 4. Performance, Resource & Privacy Acceptance Criteria
*(Evaluated on standard local developer hardware: 4-core CPU, 8 GB RAM, offline mode)*

| Metric | Target | Measurement Method |
| :--- | :--- | :--- |
| **1,000-row CSV end-to-end audit** (parse + normalize + detect) | **<= 500 ms** (p95) | JUnit/JMH or Spring integration timing test |
| **10,000-row CSV end-to-end audit** (approx. 3–5 years of active statements) | **<= 2,500 ms** (p95) | Synthetic 10k-row benchmark fixture |
| **Peak JVM Heap Usage (10,000 rows)** | **<= 256 MB** | JVM memory instrumentation test |
| **Network Egress During Local Audit** | **0 outbound requests** | Offline execution / network-disabled test |
| **Sensitive Data in Logs & Disk** | **0** raw narrations, amounts, or account numbers in logs; **0** persisted statement files on disk by default | Log-capture & filesystem-diff tests |
