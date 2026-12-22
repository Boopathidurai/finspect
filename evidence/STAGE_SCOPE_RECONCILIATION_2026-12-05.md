# Understand and PRD scope reconciliation

- **Task ID / lifecycle stage:** Understand / Plan scope reconciliation.
- **Timestamp (ISO 8601 + time zone):** 2026-12-05T19:33:16+05:30, Asia/Kolkata.
- **Repository commit before / after:** Not recorded / not committed.
- **Task goal & acceptance:** Make the current synthetic MVP authoritative and label bank-specific Understand requirements as unverified proposals.
- **Selected model and reasoning effort:** Not observable in this evidence record.
- **Rationale:** The original PRD permits only invented formats, while later Understand files label hypothetical bank profiles P0 despite lacking verified issuer specifications.
- **Actual tool usage:** Read PRD, Understand documents and ADR; edited documentation; ran `git diff --check` and `git status --short`.
- **Files modified:** `docs/PRD.md`; `docs/adr/0002-synthetic-mvp-scope.md`; `docs/01-understand/01-repo-inspection-and-problem-evaluation.md`, `03-statement-profiles-and-pdf-limitations.md`, `04-canonical-transaction-model.md`, `05-edge-cases-catalog.md`, `06-acceptance-criteria.md`, `07-privacy-and-threat-model.md`, `08-mvp-scope-and-assumptions.md`; this record.
- **Commands and results:** `git diff --check` exited 0 with Git line-ending notices and no whitespace errors. A broad `rg` query using a Windows wildcard path failed with an invalid-path error; direct file reads and the diff review supplied the needed context. No tests were run because this task changed documentation only.
- **Privacy and correctness:** No personal data or external systems were accessed. Synthetic examples remain labeled invented. Issuer support remains behind explicit format and validation gates.
- **Remaining work:** Obtain verified, consented issuer structures before implementing or claiming bank-named profiles; complete the candidate extension and quality evaluation if later selected.
