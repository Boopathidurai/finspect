# Add optional local accounts

- **Task ID / lifecycle stage:** User registration and profile / Build, Test, Review, Document, Ship
- **Timestamp (ISO 8601 + time zone):** 2026-12-20 11:17 Asia/Kolkata
- **Repository commit before / after:** `0558721164b4e8f2a3b498420571e5348a91d3b9` / not committed
- **Task goal & expected acceptance:** Add account registration, login, profile read/edit and logout while retaining sample and statement flows without login.
- **Selected model:** Not observable in this task record.
- **Reasoning effort:** Not observable in this task record.
- **Why chosen:** The user requested registration, login, profile and logout.
- **Features actually used:** Repository read, API service/controller and frontend edits, unit tests, Maven package, local loopback account flow verification.
- **Codex session reference or approved redacted export:** Not recorded.
- **Human review and decisions:** Accounts are optional. The demo remains usable without signing in. Account data is memory-only for this local MVP.
- **Files modified:** `backend/api/src/main/java/dev/finspect/api/LocalAccounts.java`; `backend/api/src/main/java/dev/finspect/api/AccountController.java`; `backend/api/src/test/java/dev/finspect/api/LocalAccountsTest.java`; `frontend/web/src/main.tsx`; `frontend/web/src/style.css`; `README.md`; `docs/03-build/implementation.md`; this evidence record.
- **Commands actually executed, exits and results:** `mvn -o -B -ntp -pl backend/api -am test` — exit 0; 11 engine and 9 API tests passed. `mvn -o -B -ntp package` — exit 0; 20 tests passed and API packaged with a temporary `codex-auth` classifier; the POM change was reverted. `npm run build` — exit 0; TypeScript/Vite passed with 19 modules transformed. Through the Vite proxy, synthetic register/profile read/profile update/login/logout checks passed; the demo endpoint also worked without login. The API was restarted afterward to clear the synthetic test account and temporary test audit.
- **Failed attempts & root-cause correction:** Account registration and UI tests were initially compiled against the in-memory API only; live verification was completed after packaging and restarting the API.
- **Security / privacy check:** Passwords are stored as salted PBKDF2WithHmacSHA256 hashes, never plain text. Bearer tokens are random opaque values held in browser session storage and API memory. No credentials are written to repository files or logs. The account store is local-only and ephemeral.
- **Evidence artifacts (relative paths):** `backend/api/src/test/java/dev/finspect/api/LocalAccountsTest.java`; `docs/03-build/implementation.md`; this record.
- **Unresolved risks and next action:** Accounts and sessions are reset on API restart and are not production identity management. Account login is optional UI identity and does not add durable cross-device account storage. Demo and local statement analysis remain accessible without an account.
