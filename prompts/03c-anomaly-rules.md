# 03C Anomaly Rules

**Stage:** 3 Build C  
**Suggested effort:** High (choose actual available model and record it; do not fabricate model use).

## Codex prompt — copy and run

You are working in the FinSpect monorepo. Read `AGENTS.md`, `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/IMPLEMENTATION_PLAN.md` and relevant prior stage evidence first.

**Scope:** Implement explainable deterministic anomaly detection.

**Tasks**
1. Implement recurring weekly/monthly/quarterly/annual grouping with calendar awareness and insufficient-data status.
2. Implement price drift baseline as median of three prior comparable charges, >5% and >=₹10 thresholds.
3. Implement probable duplicate debits distinct from repeated imports, with timestamp-availability caveats and reversal matching.
4. Implement post-cancellation checks only from user-supplied effective cancellation date.
5. Implement expected refund matching with promised due date, partial credits and statement coverage sufficiency.
6. Emit evidence IDs, rule version, limitations, amount impact type; compute validation precision/recall on labeled synthetic dataset.

**Required deliverables:** Core anomaly engine, evidence-rich findings and golden tests.

**Acceptance gates:** No false certainty, BigDecimal arithmetic, Feb/month boundaries, refunds and mixed-currency tests pass.

**Restrictions:** Use synthetic data; keep money calculations deterministic with `BigDecimal`; separate findings from confirmed losses; do not leak financial data into logs; never fabricate tests, models, commits or verification. Before implementing, summarize proposed files, assumptions, success criteria and validation commands. Implement this step only, run available tests, show actual results, and create an honest evidence draft using `evidence/EVIDENCE_TEMPLATE.md`. Obtain user approval before pushes/deployments/charged resources. Do not start the next stage in this session.
