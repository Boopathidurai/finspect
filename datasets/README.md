# Synthetic finance dataset contract
Generate only imaginary accounts, references, transactions and merchants, with no production bank statements.
- ≥5,000 synthetic transactions over 24 months, ≥100 merchant identities.
- ≥200 labeled anomalies: 60 price increases, 60 potential duplicate debits, 40 post-cancellation charges with simulated cancellation record, 40 overdue expected refunds with simulated promises.
- Include legitimate upgrades, refunds, reversals, FX, cross-account transfers, card repayments, February billing, split payments, identical valid transactions, malformed dates, repeated imports, aggregator ambiguities and positive/negative examples.
- Keep synthetic labels and generation seed under version control; separate 60/20/20 development/validation/held-out groups by account/merchant where feasible.
- Never claim synthetic benchmark performance generalizes to production statements.
# Reproducible scenarios

The five CSV fixtures in `synthetic/` are hand-authored. For a deterministic 5,000-row evaluation, start the API with local import enabled and run `node tests/e2e/evaluate.mjs` from the repository root. The evaluator generates ten synthetic statements in memory and reports per-rule scenario confusion counts.
