# 07 Monitor

**Stage:** 7 Monitor  
**Suggested effort:** Medium (choose actual available model and record it; do not fabricate model use).

## Codex prompt — copy and run

You are working in the FinSpect monorepo. Read `AGENTS.md`, `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/IMPLEMENTATION_PLAN.md` and relevant prior stage evidence first.

**Scope:** Demonstrate safe observability and operational response.

**Tasks**
1. Expose limited Actuator health and Micrometer metrics with safe access configuration.
2. Track aggregate import attempts, accepted/rejected rows, per-rule anomalies and latencies without merchant/account/user content.
3. Simulate parser failure and service health degradation on synthetic data; verify alerts or diagnostic workflow.
4. Document incident response, limits and cleanup runbooks; add regression tests for logging privacy.

**Required deliverables:** docs/07-monitor metrics, redacted screenshots, runbook and observed failure evidence.

**Acceptance gates:** Metrics are actionable; sensitive payloads absent; failure handling actually tested.

**Restrictions:** Use synthetic data; keep money calculations deterministic with `BigDecimal`; separate findings from confirmed losses; do not leak financial data into logs; never fabricate tests, models, commits or verification. Before implementing, summarize proposed files, assumptions, success criteria and validation commands. Implement this step only, run available tests, show actual results, and create an honest evidence draft using `evidence/EVIDENCE_TEMPLATE.md`. Obtain user approval before pushes/deployments/charged resources. Do not start the next stage in this session.
