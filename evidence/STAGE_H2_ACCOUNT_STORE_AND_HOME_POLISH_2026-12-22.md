# H2 account store and signed-in home polish

- **Task ID / lifecycle stage:** H2 account persistence and account-home UX / Build, Review, Document, Ship
- **Timestamp (ISO 8601 + time zone):** 2026-12-22 00:14 UTC
- **Repository commit before / after:** Not recorded / not committed
- **Task goal & expected acceptance:** After successful sign-in, show the normal home screen without opening profile settings; replace the pawn profile icon, refine the sign-in header copy, and persist account records in H2.
- **Selected model:** Not observable in this task record.
- **Reasoning effort:** Not observable in this task record.
- **Why chosen:** The user requested these UI changes and H2 as a replaceable backend database.
- **Features actually used:** Repository read, source edits, frontend production build, Maven dependency resolution/build, local service restart and HTTP health checks.
- **Codex session reference or approved redacted export:** Not recorded.
- **Human review and decisions:** Use file-backed H2 at `data/finspect.mv.db`. Persist account names, emails, salts, and PBKDF2 hashes. Keep session tokens, recovery codes, active audits, and parsed transactions in memory. Environment variables configure the datasource URL, user, password, and driver. Use a two-letter account avatar and keep profile settings behind an explicit click.
- **Files modified:** `backend/api/pom.xml`; `backend/api/src/main/resources/application.properties`; `backend/api/src/main/java/dev/finspect/api/LocalAccounts.java`; `frontend/web/src/main.tsx`; `frontend/web/src/style.css`; `.gitignore`; `README.md`; `docs/03-build/implementation.md`; `docs/ARCHITECTURE.md`; this record.
- **Commands actually executed, exits and results:** `npm run build` — exit 0. `mvn -o -B -ntp -DskipTests package` — failed because H2/JDBC dependencies were absent from the local cache. `mvn -B -ntp -DskipTests package` after approved dependency access — exit 0; API and engine compiled and packaged; tests were skipped. Services restarted; frontend returned HTTP 200, API health returned `UP`, the local-import capability returned `true`, and `data/finspect.mv.db` was created.
- **Failed attempts & root-cause correction:** Offline Maven could not resolve `spring-boot-starter-jdbc` and H2; reran Maven with network access and completed successfully.
- **Security / privacy check:** H2 stores only account profile fields and salted password hashes. H2 files are ignored by Git. Statement files and transaction rows remain in the API's bounded in-memory audit store. API stays loopback-bound.
- **Evidence artifacts (relative paths):** This record; frontend build output and API health/capability responses from this Codex session.
- **Unresolved risks and next action:** Sessions and active audits still expire/reset with backend restart. H2 file persistence is local and single-instance; changing database vendors may require vendor-specific schema adjustments. Password recovery remains local-code based without email delivery. Tests were not run.
