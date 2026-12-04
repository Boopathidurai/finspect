# 03B Merchant Normalization

**Stage:** 3 Build B  
**Suggested effort:** High (choose actual available model and record it; do not fabricate model use).

## Codex prompt — copy and run

You are working in the FinSpect monorepo. Read `AGENTS.md`, `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/IMPLEMENTATION_PLAN.md` and relevant prior stage evidence first.

**Scope:** Resolve merchants and import overlap without conflating payments.

**Tasks**
1. Implement channel-aware parsing and alias dictionary.
2. Use deterministic normalized alias matches; conservative fuzzy suggestions labeled as ambiguous.
3. Never treat aggregator as merchant without underlying evidence.
4. Deduplicate repeated imports using account/date/reference/amount/source, preserving true identical debits.
5. Write unit/property-based tests for merchant collision and account isolation.

**Required deliverables:** Normalization and duplicate-import implementation + tests.

**Acceptance gates:** Merchant ambiguity surfaced; identical real debits retained; repeated import cannot inflate spend.

**Restrictions:** Use synthetic data; keep money calculations deterministic with `BigDecimal`; separate findings from confirmed losses; do not leak financial data into logs; never fabricate tests, models, commits or verification. Before implementing, summarize proposed files, assumptions, success criteria and validation commands. Implement this step only, run available tests, show actual results, and create an honest evidence draft using `evidence/EVIDENCE_TEMPLATE.md`. Obtain user approval before pushes/deployments/charged resources. Do not start the next stage in this session.
