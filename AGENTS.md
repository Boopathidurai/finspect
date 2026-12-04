# FinSpect agent instructions

## Purpose and scope
Build a privacy-first, explainable, recurring-spend and billing anomaly inspector in a **single** public-ready monorepo. The MVP is NOT a live bank integration, fraud adjudicator or automatic subscription cancellation service.

## Repository and ownership
- `frontend/web`: React, TypeScript, Vite. Frontend owns presentation, file selection and user workflows.
- `backend/api`: Java 21, Spring Boot. Owns API validation, sessions, orchestration, persistence, observability.
- `backend/engine`: plain Java 21 Maven library independent of Spring/HTTP/DB. Owns transaction models, parsing adapters, normalization, matching and deterministic anomaly rules.
- Root Maven aggregator builds `backend/engine` before `backend/api`; npm build is separate.
- Never split the project into multiple repositories. Never create new infrastructure without a requirement.

## Financial correctness
- Use `BigDecimal` for monetary values, explicit ISO currencies and debit/credit directions. Never use floats for monetary arithmetic.
- Separate `potential anomaly`, `user-confirmed issue`, `estimated future impact` and `verified recovered amount`.
- Distinguish duplicate imports from duplicate charges; refunds/reversals from expenses; account transfers from spending.
- Do not infer subscription cancellation, a free trial, unauthorized fraud or refund promises from statements alone.
- Preserve distinct subscription identities under shared payment aggregators. Ambiguity must be disclosed.
- Calendar-aware recurring windows, not 30-day assumptions; calculate and label confidence transparently.
- Every finding must trace to source transaction IDs, rule ID, explanation, and data limitations.

## Privacy/security
- Use synthetic fixtures only in the public repo. No real financial statements or credentials.
- Do not log raw descriptions, uploaded files, account numbers, PII, tokens or full payloads.
- The public demo uses synthetic data. Real statement processing may occur in explicitly local-run mode only until privacy architecture is validated.
- File size limits, content sniffing, input validation, CSV formula injection protection, PDF parser safety, dependency auditing and authorization tests are required.
- No external LLM transmission of financial data by default.

## Working protocol for each task
1. Read `AGENTS.md`, relevant specs, ADRs, task prompt and existing tests.
2. First report scope, affected files, acceptance criteria, assumptions and planned verification.
3. Implement only approved task scope, in small auditable changes. Favor tests before functional changes.
4. Execute the relevant tests; record actual commands/results; never claim unrun tests passed.
5. Review changes for correctness, privacy and regression risk. Keep README/docs current.
6. Append an evidence record using `evidence/EVIDENCE_TEMPLATE.md`: timestamp/time zone, task, model and reasoning effort **if observable**, rationale, actual tool usage, commit SHA if committed, failures and fixes.
7. Do not invent model settings, citations, interviews, metrics, screenshots, logs, Git history or deploy URLs.
8. Request confirmation before external actions such as pushes, deployments, cloud charges, modifying remote systems or accessing personal data.

## Quality bar
- Clean module boundaries and runnable instructions.
- Tests cover amount/date parsing, sign, currency, recurrence, merchant collisions, duplicate imports, refunds, February, overlapping statements and unsupported files.
- Target ≥90% anomaly precision, ≥85% recall on labeled synthetic holdout; these are targets, not achievements.
- Benchmark 5,000 CSV transactions on disclosed hardware; report actual p95 and failures.
- Keep the demo working without user signup, real financial data or paid API keys.

## Submission evidence
Maintain honest stage records in `evidence/` and commits spanning the lifecycle. An `AGENTS.md` file is not itself proof of Codex usage. Do not claim contest compliance until official rules are verified.
