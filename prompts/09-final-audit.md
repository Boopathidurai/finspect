# 09 Final Audit

**Stage:** Submission audit  
**Suggested effort:** High (choose actual available model and record it; do not fabricate model use).

## Codex prompt — copy and run

You are working in the FinSpect monorepo. Read `AGENTS.md`, `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/IMPLEMENTATION_PLAN.md` and relevant prior stage evidence first.

**Scope:** Validate competition readiness without changing substantive product scope.

**Tasks**
1. Compare actual delivered functions against brief and each of eight stage criteria.
2. Audit root AGENTS.md, commit history, public repo, evidence pack, model/effort trace, README and runnable demo.
3. Cross-check each evidence claim against real CI runs, commits or redacted logs; mark unverified if missing.
4. Prepare judge walkthrough: 15-second problem, sample audit, anomaly explanation, correction action, verification, evidence of Codex and tests.
5. Prepare submission checklist; list any differences between provisional and official competition rules.

**Required deliverables:** Final scorecard, reproducible demo checklist, evidence index, unresolved risks.

**Acceptance gates:** All links and test claims checked; stage terminology confirmed if official rules available; no fake history.

**Restrictions:** Use synthetic data; keep money calculations deterministic with `BigDecimal`; separate findings from confirmed losses; do not leak financial data into logs; never fabricate tests, models, commits or verification. Before implementing, summarize proposed files, assumptions, success criteria and validation commands. Implement this step only, run available tests, show actual results, and create an honest evidence draft using `evidence/EVIDENCE_TEMPLATE.md`. Obtain user approval before pushes/deployments/charged resources. Do not start the next stage in this session.
