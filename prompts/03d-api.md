# 03D Api

**Stage:** 3 Build D  
**Suggested effort:** Medium (choose actual available model and record it; do not fabricate model use).

## Codex prompt — copy and run

You are working in the FinSpect monorepo. Read `AGENTS.md`, `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/IMPLEMENTATION_PLAN.md` and relevant prior stage evidence first.

**Scope:** Expose engine through secure and versioned Spring Boot endpoints.

**Tasks**
1. Implement synthetic sample audit, upload audit, audit findings, case status, rule setting endpoints from approved OpenAPI.
2. Limit allowed uploads, size, processing resources; return actionable row error details without PII leaks.
3. Public demo may only process synthetic data; design local-only private release for user files.
4. Use bounded local persistence or session state; do not retain raw files without opt-in.
5. Add Spring tests and engine/API integration tests, handle invalid IDs and access isolation.

**Required deliverables:** API controllers/services, contract tests, local sample route.

**Acceptance gates:** Run end-to-end sample API on synthetic dataset; no raw payload logs; errors/invalid files tested.

**Restrictions:** Use synthetic data; keep money calculations deterministic with `BigDecimal`; separate findings from confirmed losses; do not leak financial data into logs; never fabricate tests, models, commits or verification. Before implementing, summarize proposed files, assumptions, success criteria and validation commands. Implement this step only, run available tests, show actual results, and create an honest evidence draft using `evidence/EVIDENCE_TEMPLATE.md`. Obtain user approval before pushes/deployments/charged resources. Do not start the next stage in this session.
