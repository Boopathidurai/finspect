# Account-scoped analysis history

- **Task ID / lifecycle stage:** Persisted analysis history / Build, Review, Document
- **Timestamp (ISO 8601 + time zone):** 2026-12-22 01:27 UTC
- **Repository commit before / after:** `6ef1cf8` / not committed
- **Task goal & expected acceptance:** Save analyses for the signed-in user and let them reopen or delete saved results after the active in-memory audit expires or the API restarts.
- **Selected model:** Not observable in this task record.
- **Reasoning effort:** Not observable in this task record.
- **Why chosen:** The user requested that completed analyses be stored and available to review later.
- **Features actually used:** Repository read, API service/controller and filter edits, frontend edits, Maven packaging, frontend production build, local service restart, HTTP health checks.
- **Codex session reference or approved redacted export:** Not recorded.
- **Human review and decisions:** Persist parsed audit views in H2 under the authenticated account email. Store transaction dates, amounts, normalized merchants, findings, and statuses; do not store statement files or raw descriptions. Provide account-scoped list/read/delete endpoints and a UI history list with read-only details.
- **Files modified:** `backend/api/src/main/java/dev/finspect/api/AccountAccessFilter.java`; `backend/api/src/main/java/dev/finspect/api/AuditController.java`; `backend/api/src/main/java/dev/finspect/api/AuditHistory.java`; `backend/api/src/main/java/dev/finspect/api/AnalysisHistoryController.java`; `frontend/web/src/main.tsx`; `frontend/web/src/style.css`; `README.md`; `docs/ARCHITECTURE.md`; `docs/03-build/implementation.md`; this record.
- **Commands actually executed, exits and results:** `npm run build` in `frontend/web` — exit 0. `mvn -o -B -ntp -DskipTests package` — first attempt failed due incorrect Jackson 2 package imports under Spring Boot 4; corrected to Jackson 3 `tools.jackson` imports; subsequent build exit 0, tests skipped. After API start, frontend returned HTTP 200, API health returned `UP`, and local imports were enabled.
- **Failed attempts & root-cause correction:** The first API compile used `com.fasterxml.jackson` imports, which are unavailable under this Spring Boot 4 dependency set. Switched to `tools.jackson.core.JacksonException` and `tools.jackson.databind.ObjectMapper`; package then succeeded.
- **Security / privacy check:** History endpoints require an authenticated account and queries are scoped to that account email. H2 stores parsed result snapshots locally; uploaded files and raw transaction descriptions are excluded. Users can delete an individual history item. The H2 file remains Git-ignored.
- **Evidence artifacts (relative paths):** This record; build output and local health/capability responses in the Codex session.
- **Unresolved risks and next action:** API persistence was not exercised with an end-to-end account upload in this task. Tests were not run. Saved history contains financial transaction summaries and must be protected with the local H2 file.
