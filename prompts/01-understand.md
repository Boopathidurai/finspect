# 01 Understand

**Stage:** 1 Understand  
**Suggested effort:** High (choose actual available model and record it; do not fabricate model use).

## Codex prompt — copy and run

You are working in the FinSpect monorepo. Read `AGENTS.md`, `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/IMPLEMENTATION_PLAN.md` and relevant prior stage evidence first.

**Scope:** Research and define the problem, without implementing application features.

**Tasks**
1. Review available secondary research with URLs and dates; distinguish verified, hypothetical and unverified claims.
2. Create customer interview plan for 10–15 real participants; do not invent interview responses.
3. Create competitor matrix with feature evidence, screenshots only with permission, and original differentiator.
4. Create representative five CSV profile specs; mark exact bank schemas unverified until real redacted samples exist.
5. Catalog ≥52 financial, parser and security edge cases, mapped to IDs and proposed tests.
6. Draft P0/P1/P2 and measurable success criteria, golden-data spec.

**Required deliverables:** docs/01-understand: problem, personas, interviews, competitor, format, edge-case, success docs; evidence draft.

**Acceptance gates:** All assumptions labeled; every unsupported bank format marked tentative; no fabricated sources or user interviews.

**Restrictions:** Use synthetic data; keep money calculations deterministic with `BigDecimal`; separate findings from confirmed losses; do not leak financial data into logs; never fabricate tests, models, commits or verification. Before implementing, summarize proposed files, assumptions, success criteria and validation commands. Implement this step only, run available tests, show actual results, and create an honest evidence draft using `evidence/EVIDENCE_TEMPLATE.md`. Obtain user approval before pushes/deployments/charged resources. Do not start the next stage in this session.
