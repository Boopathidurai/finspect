# 02 Plan Design

**Stage:** 2 Plan / Design  
**Suggested effort:** High (choose actual available model and record it; do not fabricate model use).

## Codex prompt — copy and run

You are working in the FinSpect monorepo. Read `AGENTS.md`, `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/IMPLEMENTATION_PLAN.md` and relevant prior stage evidence first.

**Scope:** Design bounded MVP and freeze testable contracts, no feature coding.

**Tasks**
1. Write ADRs for monorepo, engine boundary, statement privacy, storage modes, deterministic anomaly rules.
2. Specify canonical Transaction/RecurrenceSeries/Finding/InvestigationCase models and status transitions.
3. Define versioned REST contracts and import error/warning semantics; create OpenAPI file.
4. Draw architecture/data flow/threat model and misuse/abuse cases.
5. Generate prioritized GitHub issue descriptions (do not post remotely without approval), dependencies and estimates; write milestone acceptance tests.
6. Design frontend screen map: sample CTA, upload, import warnings, dashboard, evidence drilldown, investigation status and settings.

**Required deliverables:** docs/02-plan-design PRD/API contract/ADRs/threat model/wireframes/backlog.

**Acceptance gates:** No unexplained money fields; API examples use synthetic data; architected to avoid sending real statements to hosted demo.

**Restrictions:** Use synthetic data; keep money calculations deterministic with `BigDecimal`; separate findings from confirmed losses; do not leak financial data into logs; never fabricate tests, models, commits or verification. Before implementing, summarize proposed files, assumptions, success criteria and validation commands. Implement this step only, run available tests, show actual results, and create an honest evidence draft using `evidence/EVIDENCE_TEMPLATE.md`. Obtain user approval before pushes/deployments/charged resources. Do not start the next stage in this session.
