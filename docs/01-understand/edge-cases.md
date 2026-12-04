# Edge-case inventory

The grouped IDs identify individual cases. See the code and stage evidence for executed coverage. Cases outside the automated scenarios remain pending.

| IDs | Candidate cases | Proposed test |
| --- | --- | --- |
| E01–E08 | UTF-8 BOM, invalid UTF-8, LF, CRLF, blank lines, quoted comma, escaped quote, embedded newline | CSV parser |
| E09–E16 | Missing header, unknown schema, extra column, missing column, blank file, PDF, binary controls, oversized file | Parser and HTTP |
| E17–E24 | Very long row, too many rows, Indian grouping, US grouping, invalid grouping, decimal precision, debit sign, credit sign | Parser |
| E25–E32 | Zero amount, both debit and credit, missing currency, unknown currency, unsupported ISO unit, missing account, invalid leap date, valid leap date | Parser |
| E33–E40 | Balance mismatch, descending dates, alias exact match, unresolved processor, distinct processor sellers, same merchant across accounts, same merchant across currencies, internal transfer | Engine |
| E41–E48 | Identical file, overlapping import, true identical charges, blank-reference overlap, weekly recurrence, month-end recurrence, quarterly cadence, annual cadence | Engine |
| E49–E56 | Insufficient history, baseline median, exact relative threshold, exact INR floor, reversal credit, partial refund, overdue coverage missing, cancellation absent | Engine |
| E57–E64 | Effective-date debit, expiry, cross-audit auth, public upload disabled, malformed JSON, cache-control, formula-like description, safe metrics labels | Engine and HTTP |
