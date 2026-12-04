# 06 Deploy

**Stage:** 6 Deploy  
**Suggested effort:** Medium (choose actual available model and record it; do not fabricate model use).

## Codex prompt — copy and run

You are working in the FinSpect monorepo. Read `AGENTS.md`, `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/IMPLEMENTATION_PLAN.md` and relevant prior stage evidence first.

**Scope:** Deliver runnable release; optionally deploy synthetic-only public demo.

**Tasks**
1. Create Dockerfiles and Compose for local web+api with safe ports and data lifetime.
2. Create production configuration with no embedded secrets and conservative resource limits.
3. Write one-command quickstart and demo script with test synthetic data.
4. Add CI build/release checks and verify a clean-environment startup.
5. If remote deployment is approved, deploy sample-only app and record actual URL/health check; otherwise mark unverified.

**Required deliverables:** docs/06-deploy instructions, release artifacts, evidence.

**Acceptance gates:** Another developer can clone and run with documented prerequisites; no fake URL and no real uploads to demo.

**Restrictions:** Use synthetic data; keep money calculations deterministic with `BigDecimal`; separate findings from confirmed losses; do not leak financial data into logs; never fabricate tests, models, commits or verification. Before implementing, summarize proposed files, assumptions, success criteria and validation commands. Implement this step only, run available tests, show actual results, and create an honest evidence draft using `evidence/EVIDENCE_TEMPLATE.md`. Obtain user approval before pushes/deployments/charged resources. Do not start the next stage in this session.
