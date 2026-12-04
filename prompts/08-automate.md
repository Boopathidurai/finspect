# 08 Automate

**Stage:** 8 Automate  
**Suggested effort:** Medium (choose actual available model and record it; do not fabricate model use).

## Codex prompt — copy and run

You are working in the FinSpect monorepo. Read `AGENTS.md`, `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/IMPLEMENTATION_PLAN.md` and relevant prior stage evidence first.

**Scope:** Automate repeatable QA and explicitly bounded audits.

**Tasks**
1. Add GitHub Actions PR CI, dependency scan and scheduled synthetic format regression jobs.
2. Add reproducible fixture generation checks and job output artifact retention with safe synthetic data only.
3. Implement opt-in local monthly reminder/audit when new files are available; never imply automatic bank access.
4. Demonstrate a broken fixture causing CI failure, repair and passing rerun, with links to actual logs.
5. Write automation rollback and permission boundaries.

**Required deliverables:** docs/08-automate workflows, observed runs, safe reminder implementation.

**Acceptance gates:** Nightly test genuinely runs in CI when authorized; no sensitive data transmitted.

**Restrictions:** Use synthetic data; keep money calculations deterministic with `BigDecimal`; separate findings from confirmed losses; do not leak financial data into logs; never fabricate tests, models, commits or verification. Before implementing, summarize proposed files, assumptions, success criteria and validation commands. Implement this step only, run available tests, show actual results, and create an honest evidence draft using `evidence/EVIDENCE_TEMPLATE.md`. Obtain user approval before pushes/deployments/charged resources. Do not start the next stage in this session.
