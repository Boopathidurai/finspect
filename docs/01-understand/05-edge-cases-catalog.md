# 05 — Comprehensive Edge Cases Catalog (60 Cases)

**Status:** Proposed extension test catalog. It is not a claim that all 60 cases are implemented or a gate already passed by the current synthetic MVP. See the [PRD](../PRD.md) and [ADR 0002](../adr/0002-synthetic-mvp-scope.md). The separate `edge-cases.md` inventory contains 64 candidate cases and still needs reconciliation with this catalog.

This catalog defines **60 candidate edge cases** across Parsing, Financial Logic, Merchant Normalization, and Security/Privacy. Each case needs an automated test before claiming the corresponding broader capability is complete.

---

## Category A: Parsing & Statement Format Edge Cases (EC-01 to EC-15)

| ID | Edge Case Scenario | Failure Mode if Unhandled | Expected Deterministic Behavior | Verification Method |
| :--- | :--- | :--- | :--- | :--- |
| **EC-01** | UTF-8 BOM (`\uFEFF`) on first header cell | First column name fails to match `Txn Date` / `Date` | Strip BOM transparently before header detection | Unit test with BOM-prefixed CSV |
| **EC-02** | Indian lakh/crore comma formatting (`1,23,456.78`) | `BigDecimal` parse exception or truncated amount | Strip thousands commas cleanly after validating Indian/standard grouping | Parameterized amount parser test |
| **EC-03** | Variable preamble metadata rows (0 to 25 lines) before header | Parser treats account metadata as transaction rows and crashes | Scan first 40 rows to locate header row matching required column signature; record skipped preamble count | Bank profile fixture tests |
| **EC-04** | Trailing footer summary / disclaimer rows (`Closing Balance`, `****`) | Footer totals parsed as fake giant transactions | Detect footer/summary markers and non-date rows; exclude from transactions and log count | Fixture tests for SBI/HDFC/ICICI/Axis |
| **EC-05** | Unquoted commas inside bank narration text | Column shift corrupts Debit/Credit/Balance fields | Detect column-count mismatch; use bank-profile tail-anchoring or flag row as `PARSE_ERROR` with line number (never silently shift amounts) | Malformed CSV unit test |
| **EC-06** | Multi-line quoted narrations containing embedded `\n` or `\r\n` | Single transaction split into broken rows | Use RFC-4180 compliant streaming CSV parser that preserves quoted newlines | Quoted-newline fixture test |
| **EC-07** | Ambiguous date format (`04/05/2026` — 4 May vs 5 Apr) | Silent date corruption breaks recurrence & duplicate windows | Apply Indian bank profile default (`dd/MM/yyyy`); for Generic CSV, inspect full column for >12 day values and require explicit user confirmation if ambiguous | Date disambiguation unit test |
| **EC-08** | Two-digit years (`14/02/26` in HDFC CSV) | Parsed as year `0026` AD | Resolve 2-digit years cleanly via `DateTimeFormatter` century pivot (`2000–2099`) and reject implausible future dates (> today + 2 days) | HDFC date parser test |
| **EC-09** | Single Amount column with `Cr` / `Dr` suffix (`1,499.00 Cr`) | Credit treated as Debit or parse error | Parse suffix case-insensitively to `CREDIT`/`DEBIT`, strip suffix before `BigDecimal` parsing | CC CSV parser test |
| **EC-10** | Negative debit amounts (`-499.00`) in Generic CSV | Negative `BigDecimal` breaks unsigned canonical invariant | Convert `-499.00` to `amount=499.00, direction=DEBIT`; handle accounting parentheses `(499.00)` identically | Generic CSV sign-convention test |
| **EC-11** | Both Debit and Credit populated on the same row (corrupt row) | Arbitrary column wins, corrupting totals | Reject row as `PARSE_ERROR` (`BOTH_DEBIT_AND_CREDIT_PRESENT`) unless one side is explicitly `0.00` | Validation unit test |
| **EC-12** | Zero-amount (`0.00`) informational/mandate-setup rows | Pollutes transaction counts or causes division-by-zero in percentage change | Isolate into non-monetary `StatementEvent` list; exclude from monetary sums | Zero-amount fixture test |
| **EC-13** | Tab-separated (`.tsv`) or semicolon-separated CSVs (e.g., SBI `.xls` text export) | Entire line parsed as single column | Auto-detect delimiter (`,`, `\t`, `;`) on header candidate row | Delimiter detection test |
| **EC-14** | Running balance mismatch mid-statement (missing row or bad parse) | Silent data loss produces wrong audit conclusions | Verify `prevBal + credit - debit == currBal` across sequential rows (handling both ascending and descending statement sort orders); emit `BALANCE_RECONCILIATION_MISMATCH` warning | Ascending & descending reconciliation tests |
| **EC-15** | Reverse-chronological statement order (newest-first vs oldest-first) | Recurrence intervals turn negative; balance check fails | Normalize internal processing order chronologically while preserving `sourceRowNumber` and intra-day sequence | Chronological normalization test |

---

## Category B: Financial Logic, Recurrence & Anomaly Detection Edge Cases (EC-16 to EC-35)

| ID | Edge Case Scenario | Failure Mode if Unhandled | Expected Deterministic Behavior | Verification Method |
| :--- | :--- | :--- | :--- | :--- |
| **EC-16** | Month-end billing clamping (Jan 31 -> Feb 28 -> Mar 31) | 28-day gap flagged as broken cadence or missed subscription | Use `YearMonth` anchor clamping (`min(anchorDay, month.lengthOfMonth())`) | Leap & non-leap year recurrence tests |
| **EC-17** | Leap year Feb 29 annual or monthly billing | Feb 29 -> Feb 28 next year fails annual match | Calendar-aware annual check allowing Feb 28/29 equivalence | Leap year unit test |
| **EC-18** | Weekend / Indian bank holiday NACH/SI settlement shift (+1 to +3 days) | Monthly subscription shifting from 1st (Sunday) to 2nd/3rd breaks recurrence | Allow configurable ±3 calendar day tolerance around expected anchor date | Holiday-shift recurrence test |
| **EC-19** | Two separate subscriptions to the same merchant (e.g., Apple ₹99 iCloud + ₹199 Apple Music, or 2 Netflix plans) | Merged into one erratic series and falsely flagged as "price jump" or "duplicate charge" | Partition series by `(normalizedMerchantKey, amountBand, billingAnchorDay)` | Golden dataset multi-plan test |
| **EC-20** | Overlapping statement re-import (Jan–Mar uploaded, then Feb–Apr uploaded) | Feb–Mar transactions flagged as 100% "duplicate charges" | Suppress overlapping rows via `importRowFingerprint` (including intra-file occurrence index) as `DUPLICATE_IMPORT_SUPPRESSED` | Overlapping-import integration test |
| **EC-21** | Legitimate same-day identical charges (e.g., 2x ₹50 metro tickets or 2x ₹200 parking) | Either collapsed as duplicate import or over-confidently labeled fraud | Preserve both rows; flag at most as low-confidence `POTENTIAL_DUPLICATE_CHARGE` (never fraud), suppressible for known high-frequency transit/micro-spend categories | Micro-spend duplicate test |
| **EC-22** | Duplicate charge immediately reversed/refunded within 0–7 days | User alerted to chase a charge that was already refunded | Link offsetting credit (`REV`/matching merchant+amount); mark original as `REVERSED` and suppress active duplicate alert while retaining audit trail | Reversal linkage test |
| **EC-23** | Partial refund (e.g., ₹2,000 order, ₹400 item refunded) | Either ignored or treated as full reversal | Link partial refund credit, set status `PARTIALLY_REFUNDED`, compute `netEffectiveAmount = 1600.00` | Partial refund test |
| **EC-24** | Credit card bill payment from savings account (both statements uploaded) | Counted as a massive recurring "expense" / leakage | Classify self-transfer / CC bill payment narrations (`CRED`, `HDFC CC AUTOPAY`, `BILLDESK CC`) as `INTERNAL_TRANSFER_OR_CC_PAYMENT`, excluded from leakage | Cross-account transfer test |
| **EC-25** | Foreign currency SaaS renewal (USD $20) fluctuating in INR (₹1,660 -> ₹1,685 -> ₹1,710) | FX fluctuation triggers false "price hike" alert or breaks fixed-amount recurrence | Recognize FX/forex pattern or apply tolerance band (e.g., ±5% for FX-tagged merchants) before flagging price creep | FX SaaS recurrence test |
| **EC-26** | Separate Forex Markup + IGST rows accompanying an international charge | Flagged as mystery recurring fees or unrelated duplicates | Group/tag `FOREX_MARKUP` and `IGST_ON_FOREX` as ancillary fee lines linked to same-day/next-day international debit | Forex fee linkage test |
| **EC-27** | Silent subscription price increase (₹499 -> ₹499 -> ₹499 -> ₹649) | Missed by strict exact-amount matcher or misclassified as new subscription | Detect same merchant + same billing anchor (±3 days) with >5% or >₹20 persistent increase -> emit `POTENTIAL_PRICE_INCREASE` with prior cycle evidence | Price creep golden test |
| **EC-28** | Introductory / promo period ending (₹1/₹2 mandate verification or 3 months @ ₹99 -> ₹499) | Claimed as "confirmed trial trap" without proof | Emit `POTENTIAL_TRIAL_OR_PROMO_CONVERSION` with neutral wording and full source transaction evidence | Promo conversion test |
| **EC-29** | Variable utility bills (electricity, postpaid mobile, broadband with late fee) | Legitimate seasonal variance flagged as "price hike" leakage | Classify utilities separately; only flag extreme statistical outliers (e.g., >50% above rolling median) as `UNUSUAL_BILL_SPIKE` | Negative-case utility test |
| **EC-30** | Quarterly, semi-annual, and annual renewals (e.g., domain renewal, Prime Annual, insurance) | Missed by monthly-only detector | Support `WEEKLY`, `MONTHLY`, `QUARTERLY`, `SEMI_ANNUAL`, `ANNUAL` cadences when statement span >= 2 cycles | Multi-cadence recurrence test |
| **EC-31** | Insufficient history window (e.g., only 1 month of statement uploaded) | Detector guesses "monthly recurring" from a single transaction | Require >= 2 occurrences (or explicit `SI`/`NACH`/`AUTOPAY` rail marker labeled `SINGLE_OBSERVATION_MANDATE`) before asserting recurrence | Short-window boundary test |
| **EC-32** | Rounding drift across 1,000+ fractional transactions (paise precision) | `double` floating-point drift (`0.1 + 0.2 = 0.30000000000000004`) | Exact `BigDecimal` summation; assert zero drift against exact paise integer sum | Property-based arithmetic test |
| **EC-33** | User marks finding as "Resolved / Cancelled" — projected vs. recovered tracking | Projected annual savings added to "Recovered Money" counter | Keep `projectedAnnualSavings` strictly separate from `confirmedRecoveredAmount`; never auto-credit recovered money without user-confirmed refund/cancellation | Action tracker state machine test |
| **EC-34** | Cancelled subscription billed again in a subsequent upload | Missed because user previously resolved it | Re-open / emit `POST_CANCELLATION_CHARGE` (high priority) referencing user's recorded cancellation date + new debit evidence | Post-cancellation regression test |
| **EC-35** | Single-day merchant batch split (e.g., Amazon splits 1 order into 2 shipments of ₹499 and ₹499) | Confidently labeled "duplicate charge" | Emit `POTENTIAL_DUPLICATE_CHARGE` with explicit disclaimer ("Verify whether this represents two separate shipments/orders") | Evidence-wording assertion test |

---

## Category C: Merchant Normalization & Identity Edge Cases (EC-36 to EC-45)

| ID | Edge Case Scenario | Failure Mode if Unhandled | Expected Deterministic Behavior | Verification Method |
| :--- | :--- | :--- | :--- | :--- |
| **EC-36** | Payment aggregator prefix (`RAZORPAY*NOTION`, `PAYU*AIRTEL`) | All Razorpay charges collapsed into one "Razorpay" subscription | Extract sub-merchant token after aggregator delimiter; record `paymentAggregator="RAZORPAY"` and `normalizedMerchantKey="notion"` | Aggregator parsing test |
| **EC-37** | Bare aggregator narration with no sub-merchant (`UPI/DR/.../RAZORPAY/...`) | Unrelated merchants merged into fake recurring series | Set `specificity=AGGREGATOR_ONLY`; disable cross-merchant price-creep grouping unless exact amount + exact anchor match | Bare-aggregator negative test |
| **EC-38** | Same merchant with shifting narration variants (`NETFLIX.COM`, `NETFLIX MUMBAI`, `UPI/NETFLIXENTERTAINMENT`) | Fragmented into 3 merchants; recurring series missed | Deterministic alias dictionary maps known variants to canonical `netflix` | Alias normalization test |
| **EC-39** | Store/branch IDs appended (`STARBUCKS #4021 BLR`, `STARBUCKS #1109 CHN`) | Every branch treated as a distinct merchant | Strip trailing store numbers, city codes, and POS terminal IDs during normalization | Token-stripping unit test |
| **EC-40** | UPI P2P transfer to an individual (`UPI/DR/.../RAHUL SHARMA/rahul@okaxis`) | Mistaken for a commercial subscription | Detect P2P/individual VPA heuristics (`@okaxis`, `@okhdfcbank`, `@ybl` without merchant keyword) and tag `PERSON_OR_P2P` (still trackable if recurring, e.g., rent/maid, but never mislabeled as SaaS) | P2P classification test |
| **EC-41** | Truncated bank narrations (bank caps field at 30–40 chars) | Suffix cut off mid-word (`AMAZON PRIME VIDE`) | Prefix/fuzzy deterministic token matching bounded by strict minimum length to prevent false merges | Truncated narration test |
| **EC-42** | Merchant rebrand or parent/subsidiary overlap (`GOOGLE *YOUTUBE`, `GOOGLE *CLOUD`, `GOOGLE *ONE`) | All Google products collapsed into one "Google" merchant | Preserve product-level key (`google_youtube`, `google_cloud`, `google_one`) before falling back to `google` | Product-granularity test |
| **EC-43** | Unicode, non-ASCII, or extra whitespace/control chars in narrations | Regex mismatch or UI layout breakage | Normalize Unicode (NFKC), strip control characters, collapse internal whitespace | Unicode sanitization test |
| **EC-44** | User defines a custom merchant alias override | Deterministic rule overwrites user correction on next run | User alias table takes precedence (`NormalizationSource.USER_ALIAS`) within the active session | Alias precedence test |
| **EC-45** | Ambiguous short tokens (`IND`, `PAY`, `INT`, `COM`) | Aggressive fuzzy matching merges unrelated merchants | Maintain stop-word list; never match on stop-words alone | Stop-word guard test |

---

## Category D: Security, Privacy & Threat Edge Cases (EC-46 to EC-60)

| ID | Edge Case Scenario | Failure Mode if Unhandled | Expected Deterministic Behavior | Verification Method |
| :--- | :--- | :--- | :--- | :--- |
| **EC-46** | CSV Formula Injection in exported audit report (`=CMD|...`, `+HYPERLINK(...)` in merchant name) | Opening exported CSV in Excel executes formulas/commands | Prefix any exported cell starting with `=`, `+`, `-`, `@`, `\t`, `\r` with a single quote (`'`) | Export sanitization security test |
| **EC-47** | Stored/Reflected XSS payload inside crafted CSV narration (`<img src=x onerror=alert(1)>`) | Script executes in React UI when displaying transaction evidence | React text escaping + strict Content-Security-Policy (`script-src 'self'`) | Frontend XSS test |
| **EC-48** | Sensitive data leaked in application logs on parse failure | Raw narration, account number, or amount written to stdout/log files | Custom redacted `toString()`, global exception handler strips raw payload before logging | Log-capture privacy assertion test |
| **EC-49** | Oversized file upload DoS (e.g., 500 MB CSV) | OOM crash of local JVM | Enforce strict upload size limit (e.g., 25 MB per file) and row cap (e.g., 100,000 rows) with streaming parser | Upload limit integration test |
| **EC-50** | Catastrophic Regex Backtracking (ReDoS) via adversarial narration string | CPU hangs indefinitely on a single row | Use linear-time / non-backtracking regexes only (no nested quantifiers); test with 10,000-char adversarial strings under <10ms timeout | ReDoS benchmark test |
| **EC-51** | Residual temporary files left on disk after multipart upload | Raw bank CSV persists in `/tmp` violating no-persistence default | Process multipart `InputStream` directly in memory (`max-file-size` in-memory threshold) or zero/delete temp buffer immediately in `finally` block | Disk-diff privacy test |
| **EC-52** | Browser `localStorage` / `sessionStorage` leaking financial data | Statement data persists in browser profile after tab closes | Keep financial state in React memory only; never write transactions or raw narrations to `localStorage`/`IndexedDB` by default | Browser storage audit test |
| **EC-53** | Localhost CSRF / DNS Rebinding attack from a malicious browser tab | Malicious website posts to `http://127.0.0.1:8080/api/...` | Enforce strict `Origin`/`Host` header validation, CORS allowlist (`http://127.0.0.1:<port>` / `http://localhost:<port>`), and anti-CSRF token | Security header integration test |
| **EC-54** | Network egress / accidental external telemetry | App phones home or loads external CDN fonts/scripts | Zero outbound HTTP calls from backend; bundle all frontend fonts/assets locally; strict CSP `connect-src 'self'` | Offline/air-gapped execution test |
| **EC-55** | Path traversal via crafted filename (`../../etc/passwd.csv`) | Arbitrary file overwrite or path disclosure | Never use client-supplied filename for filesystem paths; assign ephemeral UUID handle and sanitize display filename | Filename sanitization test |
| **EC-56** | Session reset / "Wipe Session" invoked by user | Stale transactions remain accessible via cached API responses or React state | Clear backend in-memory session store, invalidate session ID, reset frontend state, return `Cache-Control: no-store` on all API responses | Session wipe verification test |
| **EC-57** | Accidental commit of real bank statement in repo | PII/financial leak in public competition repository | `.gitignore` blocks `*.csv`, `*.pdf`, `*.xlsx` outside `datasets/synthetic/`; pre-commit check verifies synthetic markers | Repo hygiene check |
| **EC-58** | Malformed UTF-8 / binary file renamed to `.csv` | Unhandled exception leaks stack trace to frontend | Validate MIME/text-ness on first 4 KB; reject binary files cleanly with `400 Bad Request` and generic user message | Binary upload rejection test |
| **EC-59** | Concurrent multi-file upload race condition in same session | Corrupted deduplication map or lost transactions | Synchronize / serialize session mutation per `sessionId` (or use immutable snapshot replacement) | Concurrency unit test |
| **EC-60** | Exporting an audit summary that inadvertently includes full account numbers | User shares summary report and exposes bank account number | Mask account identifiers by default in all exports (`XXXX1234` or user alias) | Export redaction test |
