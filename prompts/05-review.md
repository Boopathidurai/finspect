# 05 Review

**Stage:** 5 Review  
**Suggested effort:** High (choose actual available model and record it; do not fabricate model use).

## Codex prompt — copy and run

You are working in the FinSpect monorepo. Read `AGENTS.md`, `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/IMPLEMENTATION_PLAN.md` and relevant prior stage evidence first.

**Scope:** Conduct structured Codex-assisted independent code/security review.

**Tasks**
1. Review financial arithmetic and ambiguous parsing rules, Spring dependency boundary and exception handling.
2. Review PII exposure, upload attack surface, log scrubbing, CSV formula injection, path traversal, PDF limits and user separation.
3. Review performance bottlenecks and supply-chain dependencies.
4. Produce prioritized findings with file/line, reproduction and severity; remediate, regression test and record human disposition.

**Required deliverables:** docs/05-review findings, fixes and reproducible outcomes.

**Acceptance gates:** No unresolved critical/high findings for public demo; distinguish reported versus observed reviews.

**Restrictions:** Use synthetic data; keep money calculations deterministic with `BigDecimal`; separate findings from confirmed losses; do not leak financial data into logs; never fabricate tests, models, commits or verification. Before implementing, summarize proposed files, assumptions, success criteria and validation commands. Implement this step only, run available tests, show actual results, and create an honest evidence draft using `evidence/EVIDENCE_TEMPLATE.md`. Obtain user approval before pushes/deployments/charged resources. Do not start the next stage in this session.
