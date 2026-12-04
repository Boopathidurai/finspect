# 03E Web

**Stage:** 3 Build E  
**Suggested effort:** Medium (choose actual available model and record it; do not fabricate model use).

## Codex prompt — copy and run

You are working in the FinSpect monorepo. Read `AGENTS.md`, `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/IMPLEMENTATION_PLAN.md` and relevant prior stage evidence first.

**Scope:** Build accessible React user experience focused on an instant demo.

**Tasks**
1. Create homepage and Load Sample Statement CTA with no signup.
2. Add import screen with unsupported-format warnings and appropriate privacy notice.
3. Add recurring spend overview, anomaly cards, confidence/evidence drawer and financial impact separation.
4. Add user-controlled investigation, cancellation/refund evidence inputs and verification status.
5. Cover loading/empty/error states, responsive accessibility and number/date localization.
6. Add Playwright user journey with synthetic sample data and optional upload fixture.

**Required deliverables:** frontend/web experience with tests and screenshots.

**Acceptance gates:** Sample → findings → explanation → case workflow passes E2E; no unsupported financial assertions.

**Restrictions:** Use synthetic data; keep money calculations deterministic with `BigDecimal`; separate findings from confirmed losses; do not leak financial data into logs; never fabricate tests, models, commits or verification. Before implementing, summarize proposed files, assumptions, success criteria and validation commands. Implement this step only, run available tests, show actual results, and create an honest evidence draft using `evidence/EVIDENCE_TEMPLATE.md`. Obtain user approval before pushes/deployments/charged resources. Do not start the next stage in this session.
