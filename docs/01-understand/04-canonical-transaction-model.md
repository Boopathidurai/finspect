# 04 — Canonical Transaction Representation

**Status:** Proposed richer schema for future work. The current engine model is smaller; this document is not an implemented contract. See the [PRD](../PRD.md) and [ADR 0002](../adr/0002-synthetic-mvp-scope.md).

## 1. Design Principles
- **Immutable & Lossless Provenance**: Every canonical transaction preserves the exact raw source fields (line number, source file ID, raw narration, raw amount string) so every downstream finding can be traced back to source evidence.
- **Unambiguous Monetary Semantics**: Amounts are strictly non-negative `BigDecimal` paired with an explicit `TransactionDirection` (`DEBIT` | `CREDIT`) and ISO-4217 currency code.
- **Separation of Import Identity vs. Economic Identity**:
  - `importRowFingerprint`: SHA-256 hash used strictly to suppress re-uploading the same statement rows (`DUPLICATE_IMPORT`).
  - `transactionId`: UUIDv7 / deterministic ID for the unique canonical record within an audit session.
- **Privacy-Safe Serialization**: `toString()` must redact `rawNarration`, `accountFingerprint`, and `counterpartyVpa` to prevent accidental log leakage.

---

## 2. Canonical Schema (Java 21 Domain Specification)

```java
public record CanonicalTransaction(
    // 1. Identity & Provenance
    UUID transactionId,
    UUID importBatchId,
    String sourceFileId,          // Ephemeral session file handle (not full OS path)
    int sourceRowNumber,          // 1-based line/row index in source file for evidence tracing
    String bankProfileId,         // e.g., "SBI_SAVINGS_CSV", "HDFC_SAVINGS_CSV", "GENERIC_CSV"
    AccountType accountType,      // SAVINGS, CURRENT, CREDIT_CARD, WALLET, UNKNOWN
    String accountFingerprint,    // Salted session-scoped SHA-256 hash of masked/user-labeled account

    // 2. Temporal Fields (Calendar-Aware)
    LocalDate transactionDate,    // Primary economic date (Txn Date)
    LocalDate valueDate,          // Nullable; settlement/value date when distinct

    // 3. Monetary Fields (Deterministic BigDecimal)
    BigDecimal amount,            // Strictly > 0.00 (zero-amount rows flagged/isolated)
    TransactionDirection direction, // DEBIT or CREDIT
    String currencyCode,          // ISO-4217, default "INR"
    BigDecimal runningBalance,    // Nullable; exact balance after txn if provided by statement
    ForeignAmount originalForeignAmount, // Nullable: { BigDecimal amount, String currencyCode }

    // 4. Raw & Normalized Description / Merchant Identity
    String rawNarration,          // Exact original narration (redacted in logs)
    PaymentRail paymentRail,      // UPI, NACH_ECS, CARD_POS, CARD_ECOM, CARD_SI, NEFT, IMPS, RTGS, ATM, BANK_FEE, INTEREST, UNKNOWN
    String bankReferenceId,       // Nullable; extracted UTR / RRN / Cheque No / Ref No
    MerchantIdentity merchant,    // Normalized merchant struct (see below)

    // 5. Deduplication & Linkage Metadata
    String importRowFingerprint,  // Deterministic hash for overlapping-statement deduplication
    TransactionStatus status,     // ACTIVE, DUPLICATE_IMPORT_SUPPRESSED, REVERSED, PARTIALLY_REFUNDED
    UUID linkedTransactionId,     // Nullable; links refund/reversal to original debit
    BigDecimal netEffectiveAmount,// amount minus linked refunds/reversals (never < 0)
    String subscriptionSeriesId   // Nullable; assigned during recurrence clustering
) {}
```

### 2.1 Supporting Value Objects

```java
public record MerchantIdentity(
    String normalizedMerchantKey,     // Canonical slug, e.g., "netflix", "spotify", "aws"
    String displayName,               // Human-readable name, e.g., "Netflix"
    MerchantSpecificity specificity,  // EXACT_MERCHANT, AGGREGATOR_WITH_SUBMERCHANT, AGGREGATOR_ONLY, PERSON_OR_P2P, UNKNOWN
    String paymentAggregator,         // Nullable: "RAZORPAY", "PAYU", "BILLDESK", etc.
    NormalizationSource source,       // DETERMINISTIC_RULE, USER_ALIAS, FALLBACK_TOKEN
    BigDecimal confidenceScore        // 0.00 to 1.00 (deterministic rule weight)
) {}

public record ForeignAmount(
    BigDecimal amount,
    String currencyCode               // e.g., "USD", "EUR", "GBP"
) {}
```

---

## 3. Fingerprinting & Deduplication Rules
1. **`importRowFingerprint` Construction**:
   - Computed as `SHA-256(accountFingerprint + "|" + transactionDate + "|" + direction + "|" + amount.stripTrailingZeros().toPlainString() + "|" + normalizedRefOrEmpty + "|" + normalizedWhitespaceRawNarration + "|" + occurrenceIndexWithinSameFile)`.
   - **Why `occurrenceIndexWithinSameFile` matters**: If a single authoritative bank statement legitimately contains *two identical rows on the same day* (e.g., two ₹150 metro/coffee charges with no distinct UTR), row 1 gets `occurrenceIndex=1` and row 2 gets `occurrenceIndex=2`.
   - When the user later re-uploads an overlapping statement covering the same date, row 1 matches `occurrenceIndex=1` (`DUPLICATE_IMPORT`) and row 2 matches `occurrenceIndex=2` (`DUPLICATE_IMPORT`), while **within the original statement both rows survive** so the duplicate-charge detector can evaluate them properly!
2. **Zero-Amount & Non-Monetary Rows**:
   - Rows with `amount == 0.00` (e.g., ₹0.00 e-mandate registration or informational rows) are stored in a separate `StatementEvent` / non-monetary log rather than polluting monetary totals, while remaining inspectable as supporting evidence (e.g., mandate setup date).
