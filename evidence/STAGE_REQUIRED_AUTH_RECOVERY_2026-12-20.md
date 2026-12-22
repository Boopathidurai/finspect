# Require sign in and add local recovery

- **Task ID / lifecycle stage:** Required account access and password recovery / Build, Review, Document
- **Timestamp (ISO 8601 + time zone):** 2026-12-20 07:35 UTC
- **Repository commit before / after:** Not recorded / not committed
- **Task goal & expected acceptance:** Require registration or sign-in before using demo or statement audits; provide password recovery; confirm current storage model; leave both services stopped.
- **Selected model:** Not observable in this task record.
- **Reasoning effort:** Not observable in this task record.
- **Why chosen:** The user asked for mandatory sign-in, a redesigned login/registration and forgotten-password flow, backend implementation, and current database information.
- **Features actually used:** Repository read, source edits, frontend production build, backend compile/package, change review.
- **Codex session reference or approved redacted export:** Not recorded.
- **Human review and decisions:** Account state remains local and in-memory. A six-digit recovery code is returned to the local browser because this repo has no configured email delivery service. No database or email provider was added.
- **Files modified:** `backend/api/src/main/java/dev/finspect/api/AccountAccessFilter.java`; `backend/api/src/main/java/dev/finspect/api/AccountController.java`; `backend/api/src/main/java/dev/finspect/api/LocalAccounts.java`; `frontend/web/src/main.tsx`; `frontend/web/src/style.css`; `README.md`; `docs/03-build/implementation.md`; this record.
- **Commands actually executed, exits and results:** `npm run build` in `frontend/web` — exit 0, TypeScript/Vite production build succeeded. `mvn -o -B -ntp -DskipTests package` — exit 0, engine and API compiled and packaged; Maven reported tests skipped. Both app services were stopped before edits and were not restarted.
- **Failed attempts & root-cause correction:** None recorded.
- **Security / privacy check:** API audit endpoints now require a valid account session in addition to existing audit tokens. Account passwords remain PBKDF2 salted hashes. Recovery codes expire after 10 minutes and are one-use; successful reset invalidates account sessions. API currently binds to loopback. The local code display is not suitable for a public hosted deployment.
- **Evidence artifacts (relative paths):** This record; build output was returned in the active Codex session.
- **Unresolved risks and next action:** Accounts, sessions, audits, and recovery challenges are in memory and disappear on API restart. There is no backend database. No email delivery, persistent database migration, rate limiting, or automated auth tests were added. App flows were not live-tested because both services were left stopped as requested.
