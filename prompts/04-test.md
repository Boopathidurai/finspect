# 04 Test

**Stage:** 4 Test  
**Suggested effort:** High (choose actual available model and record it; do not fabricate model use).

## Codex prompt — copy and run

You are working in the FinSpect monorepo. Read `AGENTS.md`, `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/IMPLEMENTATION_PLAN.md` and relevant prior stage evidence first.

**Scope:** Verify financial, performance, compatibility and security quality.

**Tasks**
1. Define test matrix from 52+ edge cases; ensure each critical case is executed or marked pending.
2. Generate reproducible ≥5,000 synthetic transactions and held-out anomaly labels without leakage.
3. Run engine/API tests, frontend E2E, property-based tests, safe malformed file checks and accessibility audits.
4. Measure separate precision/recall per anomaly class with confusion matrix.
5. Benchmark 5,000 rows on declared hardware and publish actual timings.
6. Record failures before fixes and retest; preserve real command output references.

**Required deliverables:** docs/04-test reports, datasets, actual benchmarks, evidence.

**Acceptance gates:** Pass gates or explicitly list missed gates and remediate; never manufacture metrics.

**Restrictions:** Use synthetic data; keep money calculations deterministic with `BigDecimal`; separate findings from confirmed losses; do not leak financial data into logs; never fabricate tests, models, commits or verification. Before implementing, summarize proposed files, assumptions, success criteria and validation commands. Implement this step only, run available tests, show actual results, and create an honest evidence draft using `evidence/EVIDENCE_TEMPLATE.md`. Obtain user approval before pushes/deployments/charged resources. Do not start the next stage in this session.
