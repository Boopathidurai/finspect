# 00 Bootstrap

**Stage:** Stage 0 / foundation  
**Suggested effort:** Medium (choose actual available model and record it; do not fabricate model use).

## Codex prompt — copy and run

You are working in the FinSpect monorepo. Read `AGENTS.md`, `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/IMPLEMENTATION_PLAN.md` and relevant prior stage evidence first.

**Scope:** Initialize monorepo structure and runnable tooling, no business features.

**Tasks**
1. Inspect current directory and preserve existing files.
2. Create root Maven aggregator for pure-Java engine and Spring Boot API, with pinned compatible dependency versions after checking current docs.
3. Create React + TypeScript + Vite frontend inside frontend/web with a baseline accessible page.
4. Wire Maven module dependency engine → API; add /health endpoint or appropriate Actuator exposure; add root README, .gitignore, .env.example and safe scripts.
5. Add minimal smoke checks; validate java, mvn, node/npm versions; do not assume availability.

**Required deliverables:** Root repository, runnable baseline scaffolding, initial test instructions, stage-0 evidence draft.

**Acceptance gates:** `mvn test` (or ./mvnw test) and `npm run build` pass where tools installed; no secret/example real data; clean README; confirm independent engine.

**Restrictions:** Use synthetic data; keep money calculations deterministic with `BigDecimal`; separate findings from confirmed losses; do not leak financial data into logs; never fabricate tests, models, commits or verification. Before implementing, summarize proposed files, assumptions, success criteria and validation commands. Implement this step only, run available tests, show actual results, and create an honest evidence draft using `evidence/EVIDENCE_TEMPLATE.md`. Obtain user approval before pushes/deployments/charged resources. Do not start the next stage in this session.
