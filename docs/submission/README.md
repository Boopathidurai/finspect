# FinSpect | Build with Codex submission

**Privacy-First Recurring Spend & Billing Anomaly Inspector**  
Prepared for the GeeksforGeeks × OpenAI Build with Codex contest, 24 December 2026 (IST).

| Item | Link / status |
| --- | --- |
| Application | [finspect.onrender.com](https://finspect.onrender.com/) (URL supplied by the author; see audit for verification status) |
| Source repository | [Boopathidurai/finspect](https://github.com/Boopathidurai/finspect) (public access verified 2026-12-24; remote main matches reviewed revision) |
| Reviewed local source | `9bce65d2ede633957a0ecc986e68fc221d86a428` |
| Codex evidence pack | [Eight-stage evidence index](../../evidence/CODEX_EVIDENCE_PACK.md) |
| Model-use records | [Model usage log](../../evidence/MODEL_USAGE_LOG.csv) |
| Submission form text | [Project description and fields](SUBMISSION_FORM.md) |
| Judge walkthrough | [Demo walkthrough and recording script](DEMO_WALKTHROUGH.md) |
| Release review | [Submission audit and gates](RELEASE_AUDIT.md) |
| Competition rules | [Verification and open questions](../COMPETITION_VERIFICATION.md) |

## The problem

Recurring bills are easy to overlook in long statements. Identical-looking debits may be duplicate imports, legitimate recurring charges or possible duplicate charges. A price increase may be unexpected, while a missing refund cannot be inferred without a user's evidence of the promise. FinSpect makes these questions inspectable instead of classifying every unexpected debit as fraud.

## The product

FinSpect makes recurring spend and potential discrepancies visible, attaches explanations and source-row evidence, separates user-confirmed outcomes from potential amounts, and supports a review workflow. The hosted sample workflow uses invented data. The hosted browser-side report performs CSV and selectable-text PDF analysis on the device; the server-side private import boundary remains explicit loopback opt-in. Neither is a live bank feed or an issuer-verified parser.

## How to assess the submission

1. Read the [demo walkthrough](DEMO_WALKTHROUGH.md), use only the supplied synthetic example, and inspect a finding's source rows.
2. Open the [evidence pack](../../evidence/CODEX_EVIDENCE_PACK.md) to trace the design, implementation, failures, tests and limitations against the eight lifecycle stages.
3. Use the [release audit](RELEASE_AUDIT.md) to distinguish historical evidence, current local checks and unverified external claims.

**Submission status:** prepared locally, not submitted. The participant has supplied the final form text: one evidence pack file up to 10 MB, public source repository and live/release URL. The exact workshop date/window and detailed judging weights remain unconfirmed. Do not treat this folder as proof of eligibility or contest compliance. Current remote CI failure remains a release gate.
