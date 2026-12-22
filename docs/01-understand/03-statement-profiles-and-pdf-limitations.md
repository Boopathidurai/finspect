# 03 — Indian Bank Statement Profiles & PDF Parsing Limitations

**Current scope:** The bank-specific columns below are unverified research hypotheses. They are not supported parser profiles or P0 commitments. The [PRD](../PRD.md) and [ADR 0002](../adr/0002-synthetic-mvp-scope.md) define the accepted synthetic-format MVP and the gate for adding any bank-named profile.

*Classification Notice: Exact bank CSV column headers and formatting vary across retail netbanking, corporate portals, YONO/mobile exports, and credit card vs. savings exports, and change periodically without notice. All bank profiles below are `[ASSUMPTION]` baselines derived from Indian BFSI conventions and MUST be verified against real (locally held, never committed) or user-contributed structural templates before parser finalization.*

---

## 1. Comparative Evaluation of Statement Profiles (P0 Target: CSV)

| Attribute | SBI (Savings / Retail) | HDFC Bank (Savings / CC) | ICICI Bank (Savings / CC) | Axis Bank (Savings / CC) | Generic CSV (Fallback) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Typical Preamble Rows** | 15–20 metadata rows (Account Name, CIF, Branch, Period, Opening Balance) before header | 18–22 metadata rows in NetBanking CSV/XLS; credit card CSVs often have 5–10 preamble rows | 6–12 preamble rows; sometimes blank separator lines before header | 10–18 preamble rows + disclaimer footer rows | 0 to N rows; user-assisted or heuristic header-row detection |
| **Typical Header Columns** | `Txn Date`, `Value Date`, `Description`, `Ref No./Cheque No.`, `Debit`, `Credit`, `Balance` | `Date`, `Narration`, `Chq./Ref.No.`, `Value Dt`, `Withdrawal Amt.`, `Deposit Amt.`, `Closing Balance` | `S No.`, `Value Date`, `Transaction Date`, `Cheque Number`, `Transaction Remarks`, `Withdrawal Amount (INR )`, `Deposit Amount (INR )`, `Balance (INR )` | `Tran Date`, `CHQNO`, `PARTICULARS`, `DR`, `CR`, `BAL`, `SOL` (or single `Amount` + `DR/CR` indicator on some CC exports) | User-mapped or auto-detected: Date, Description, Amount (or Debit + Credit), optional Reference, optional Balance |
| **Common Date Formats** | `dd MMM yyyy` (e.g., `14 Jan 2026`) or `dd/MM/yyyy` | `dd/MM/yy` (2-digit year!) or `dd/MM/yyyy` | `dd/MM/yyyy` or `dd-MM-yyyy` | `dd-MM-yyyy` or `dd/MM/yyyy` | ISO `yyyy-MM-dd`, `dd/MM/yyyy`, `dd-MM-yyyy`, `dd MMM yyyy`, `MM/dd/yyyy` (explicit locale selector required for ambiguous dates!) |
| **Amount & Sign Conventions** | Split `Debit` / `Credit` columns; empty cell or whitespace for unused side; commas in Indian format (`1,25,000.00`) | Split `Withdrawal Amt.` / `Deposit Amt.`; trailing spaces common; CC exports may use single Amount + `Cr` suffix (e.g., `1,499.00 Cr`) | Split Withdrawal / Deposit columns; occasional `0.00` instead of blank | Split `DR` / `CR` or single `Amount` + `DR`/`CR` flag; trailing `Cr`/`Dr` on balances | Must support both split Debit/Credit and single signed Amount (`-1499.00`) or Amount + Dr/Cr indicator |
| **Footer / Non-Txn Rows** | Disclaimer text, closing summary, blank lines | `********` divider rows, `STATEMENT SUMMARY` block | Legends, total debit/credit summary rows | `OPENING BALANCE`, `TRANSACTION TOTAL`, `CLOSING BALANCE` rows inside table | Heuristic skip + explicit count of skipped non-transaction rows shown to user |
| **File / Encoding Quirks** | Often actually Tab-separated (`.xls` HTML/TSV) renamed as `.csv` or `.xls`; UTF-8 or Windows-1252 | Delimited text with fixed-width padding spaces inside quoted fields; occasional stray commas in narrations | UTF-8 with BOM (`\uFEFF`); trailing spaces in headers (`Withdrawal Amount (INR )`) | Extra commas in `PARTICULARS` without strict RFC-4180 quoting in older exports | UTF-8, UTF-8-BOM, ISO-8859-1 / Windows-1252; delimiters `,`, `;`, `\t` |

### 1.1 Indian Payment Rail Narration Patterns (Cross-Bank)
Normalized extraction must recognize standard Indian payment rail prefixes/structures:
- **UPI**: `UPI/DR/412345678901/NETFLIX/HDFC/netflix@hdfcbank/...` or `UPI-SWIGGY-swiggy@icici-412345678901-Payment`
- **NACH / ECS / Standing Instruction (SI)**: `NACH-DR-ADITYA BIRLA-00012345`, `ACH D- BAJAJ FINANCE`, `SI-NETFLIX.COM`, `AUTOPAY-...`
- **POS / Card / E-Commerce**: `POS 4321XXXXXXXX1234 AMAZON PAY INDIA`, `ECOM PUR SPOTIFY MUMBAI`, `INTL POS OPENAI *CHATGPT USD 20.00`
- **Payment Aggregators (High Collision Risk)**: `RAZORPAY*...`, `PAYU*...`, `BILLDESK*...`, `CCAVENUE*...`, `CASHFREE*...`, `BDPG*...` — *Critical Rule*: Never normalize the aggregator itself (`RAZORPAY`) as the merchant if a sub-merchant token is present; if only the aggregator appears, mark merchant specificity as `AGGREGATOR_ONLY` to avoid false recurring grouping across unrelated merchants.
- **NEFT / IMPS / RTGS**: `NEFT CR-HDFC0001234-CLIENT NAME-...`, `IMPS-P2A-412345678901-...`
- **Reversals / Refunds / Charges**: `REV-UPI-...`, `REVERSAL OF...`, `REFUND...`, `FOREX MARKUP FEE`, `IGST ON FOREX MARKUP`, `ANNUAL FEE REVERSAL`.

---

## 2. PDF Parsing Limitations & Format Verification Requirements

### 2.1 Structural Limitations of Indian Bank Statement PDFs
1. **Password Protection & Encryption**: Nearly all Indian bank/credit card PDF statements are AES/RC4 password-protected (combinations of PAN, DOB, customer ID, name prefix). Handling passwords securely in-memory without logging them adds UI/security complexity.
2. **No Semantic Table Structure**: PDF is a page-layout format (glyphs at X/Y coordinates), not a tabular data format. Columns are inferred visually, not structurally.
3. **Multi-Line Wrapped Narrations**: UPI and NEFT narrations frequently wrap across 2–5 lines. Without precise Y-coordinate line grouping and column-boundary heuristics, wrapped lines fragment into phantom rows or corrupt adjacent transactions.
4. **Page Breaks, Repeated Headers & Mid-Statement Summaries**: Multi-page statements repeat bank logos, account headers, page footers (`Page 3 of 12`), and promotional banners (especially on credit card statements) between transaction rows.
5. **Scanned / Image-Only PDFs**: Passbook scans or print-to-image PDFs contain no extractable text layer; deterministic text extraction (`PDFBox`) yields empty strings, and OCR introduces digit misreads (`8` vs `B`, `0` vs `O`, `1` vs `7`) that are **unacceptable** for deterministic financial auditing without mandatory human verification.
6. **Layout Drift Across Products**: Even within a single bank (e.g., HDFC), a Savings Statement PDF, a Regalia Credit Card PDF, and a Millennia Credit Card PDF use distinct coordinate grids, column orders, and reward-point summary boxes.
7. **Font Encoding / Custom ToUnicode CMaps**: Some bank PDF generators embed subsetted fonts with broken `ToUnicode` maps, causing garbled characters or dropped minus signs / `Cr` indicators.

### 2.2 Architectural Decision & Format Verification Requirements
- **Earlier P0 proposal (deferred):** Add SBI, HDFC, ICICI and Axis CSV profiles plus a Generic CSV mapping wizard after the ADR 0002 format gate. Current P0 supports five invented CSV layouts.
- **PDF Policy (`[PROPOSED]`)**: Defer full PDF extraction to **P1/P2** (or provide an experimental text-layer-only PDF parser strictly gated behind mandatory balance reconciliation and preview confirmation). Never silently ingest a PDF with unverified row totals.
- **Mandatory Format Verification Checklist (For Any Supported Profile — CSV or PDF)**:
  1. **Header & Profile Confidence**: Match required columns (Date, Description, Amount/Dr+Cr) with explicit confidence score; fall back to interactive column mapping if ambiguous.
  2. **Row-Level Completeness**: Report `totalRawRows`, `parsedTransactions`, `skippedMetadataRows`, and `failedRows` (with exact line numbers and error reasons).
  3. **Running Balance Reconciliation Check**: Whenever a `Balance` column is present, verify row-by-row:
     `previousBalance + credit - debit == currentBalance` (exact `BigDecimal` equality).
     Any discrepancy must surface a prominent `BALANCE_RECONCILIATION_MISMATCH` warning — never silently ignore missing or misparsed rows.
  4. **Statement Period & Currency Verification**: Confirm parsed min/max dates and currency (`INR` default; flag foreign currency tokens separately).
  5. **Template Regression Suite**: Every bank profile must have a versioned synthetic test fixture covering preamble, wrapped text, commas, BOM, empty cells, and footer rows.
