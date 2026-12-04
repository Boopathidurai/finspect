# 30-day step-by-step implementation plan

**Clock begins on actual workshop date**; never substitute current calendar date for official start. Prompts are sequential; run a stage gate before proceeding.

| Days | Milestone | Evidence & acceptance gate |
|---|---|---|
| 1–2 | 00 Bootstrap | Monorepo, root AGENTS.md, Maven/npm layout, clean README, initial commit |
| 2–4 | 01 Understand | 10–15 interview plan (real results pending), competitor/format review, 52+ edge cases, acceptance criteria |
| 4–6 | 02 Plan/Design | PRD, API contracts, ADRs, threat model, data model, GitHub issues, approved scope |
| 6–8 | 03A Engine foundation | Canonical models, CSV parser adapters, valid/invalid fixtures, tests passing |
| 9–11 | 03B Normalization | merchant resolution, ambiguity reporting, dedup import, tests |
| 12–15 | 03C Rules | recurrence, price drift, duplicate charges, cancellation/refund rules and explanations; golden fixtures |
| 16–18 | 03D API | sample and import endpoints, validation, findings APIs, structured safe logs |
| 19–21 | 03E Web | upload/sample dashboard, evidence drilldown, investigation UX, accessible states |
| 22–24 | 04 Test | unit, integration, E2E, property-based, benchmark, precision/recall on held-out data |
| 24–25 | 05 Review | Codex diff/security/performance review, fixes/regression evidence |
| 26–27 | 06 Deploy | runnable Compose release, optional demo URL, setup verification on clean machine |
| 28 | 07 Monitor | actuator/metrics, sanitized telemetry, failure simulation and runbook |
| 29 | 08 Automate | CI, nightly synthetic regressions, bounded scheduling and report |
| 30 | Final audit | evidence pack, model log, video/demo script if required, links, independent smoke test |

## Critical path
Ship end-to-end sample audit by day 21; cut optional features first if behind. PDF P1 should not jeopardize reliable CSV P0. No feature is 'done' without tests and traceable findings.

## Manual gates
1. Verify the official competition rules and workshop deadline as soon as materials are supplied.
2. Approve major scope/architecture decisions before code.
3. Verify all claims and security boundaries before public release.
4. Confirm the actual model/effort before each Codex session, using supported controls in that environment.
