# Implementation and limits

The engine parses five invented CSV profiles, checks running balances and provides a positional signed-header fallback to callers. The API accepts one CSV per audit. Engine-level overlap matching can remove identical uploads or repeated reference-backed occurrences across multiple inputs; cross-audit aggregation is pending.

Exact aliases are supported. Processor descriptors are excluded from merchant rules because they do not establish underlying identity. Same-merchant multi-plan identification and fuzzy suggestions remain pending. Recurrence tests the most recent three or four debits per account, merchant and currency. Charge history can be incomplete, and close dates or equal amounts can be legitimate.

The web app handles sample creation, local CSV, warnings, evidence, case status, user-provided terms and price thresholds. Audit state is in-memory. Terms apply to one chosen debit at a time. The refund calculation reports a potential shortfall and requires observed account and currency activity after the due date. There is no verified recovery ledger or subsequent-import case linkage.
