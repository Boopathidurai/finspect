# 03A Engine Ingestion

**Stage:** 3 Build A  
**Suggested effort:** High (choose actual available model and record it; do not fabricate model use).

## Codex prompt — copy and run

You are working in the FinSpect monorepo. Read `AGENTS.md`, `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/IMPLEMENTATION_PLAN.md` and relevant prior stage evidence first.

**Scope:** Pure Java canonical domain and CSV import adapters only.

**Tasks**
1. Add `backend/engine` domain records/enums with BigDecimal, currency, LocalDate and source row IDs.
2. Build safe CSV reader with headers/encoding/BOM, profile detection and manual mapping fallback contract.
3. Implement synthetic format adapters for 5 profiles with unit tests for commas, quoted values, debit/credit signs, Indian numbering and invalid dates.
4. Add immutable import result with accepted rows, row-level warnings, rejected rows and statement coverage.
5. Check running balances when enough information exists; never silently drop errors.

**Required deliverables:** Engine ingestion library, synthetic fixtures and unit tests.

**Acceptance gates:** Accurate amount handling; supported fixture round-trip; unsupported formats and malformed input safely rejected.

**Restrictions:** Use synthetic data; keep money calculations deterministic with `BigDecimal`; separate findings from confirmed losses; do not leak financial data into logs; never fabricate tests, models, commits or verification. Before implementing, summarize proposed files, assumptions, success criteria and validation commands. Implement this step only, run available tests, show actual results, and create an honest evidence draft using `evidence/EVIDENCE_TEMPLATE.md`. Obtain user approval before pushes/deployments/charged resources. Do not start the next stage in this session.
