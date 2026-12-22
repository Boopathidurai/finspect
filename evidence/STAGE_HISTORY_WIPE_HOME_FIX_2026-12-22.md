# History deletion, audit wipe, and home navigation fix

- **Task ID / lifecycle stage:** Repair account-scoped history actions and navigation / Build, Review, Document
- **Timestamp (ISO 8601 + time zone):** 2026-12-22 07:09 +05:30
- **Repository commit before / after:** `6ef1cf8` / not committed
- **Task goal & expected acceptance:** Explain and fix failures deleting saved analyses and wiping an active audit, and make the FinSpect brand return to the home view.
- **Selected model:** Not observable in this task record.
- **Reasoning effort:** Not observable in this task record.
- **Why chosen:** The user reported these three actions were failing or not navigating as expected.
- **Features actually used:** Repository read, frontend and API source review, frontend edits, API controller edits, production builds, local HTTP availability check.
- **Codex session reference or approved redacted export:** Not recorded.
- **Human review and decisions:** Account API routes require `X-Finspect-Account`. Audit wipe now sends the account token and dispatches a session-expiry event on authentication failure. Saved-history deletion is account-scoped and idempotent so deleting an already absent entry still clears the UI. The brand link resets the active view and returns to `#home`. On API restart, users must sign in again because account sessions are held in API memory; saved history is held in H2.
- **Files modified for this task:** `frontend/web/src/main.tsx`; `backend/api/src/main/java/dev/finspect/api/AnalysisHistoryController.java`; this record.
- **Commands actually executed, exits and results:** `npm run build` in `frontend/web` — exit 0. `mvn -o -B -ntp -DskipTests package` — exit 0 (tests skipped). Local requests to API port 8080 and frontend port 5174 timed out; an end-to-end browser action was not verified.
- **Failed attempts & root-cause correction:** History and audit routes require an account header in addition to the audit bearer token. A backend restart also invalidates account tokens held by the browser. The API helper now recognizes `authentication_required` and clears stale account UI state; wipe sends the required account header directly.
- **Security / privacy check:** History deletion remains scoped to the authenticated email. Audit wipe still checks the audit bearer token and the active audit remains in API memory. No statement content was added to evidence.
- **Evidence artifacts (relative paths):** This record; production build output in the Codex session.
- **Unresolved risks and next action:** Services were not running/responding during the local availability check. Sign in again after starting the API, then manually confirm wipe, history deletion, and brand navigation in the browser. Tests were not run.
