# Restore sample and local upload actions

- **Task ID / lifecycle stage:** Frontend/API proxy recovery / Build, Test, Review, Ship
- **Timestamp (ISO 8601 + time zone):** 2026-12-20 11:03 Asia/Kolkata
- **Repository commit before / after:** `0558721164b4e8f2a3b498420571e5348a91d3b9` / not committed
- **Task goal & expected acceptance:** Restore the sample action and local statement upload option, and make the UI's automatic folder watcher use the matching local API URL.
- **Selected model:** Not observable in this task record.
- **Reasoning effort:** Not observable in this task record.
- **Why chosen:** The user reported that neither sample loading nor local file upload worked and could not find the statement-loading options.
- **Features actually used:** Read Vite/API configuration, change the watcher API default with migration for the old local setting, restart the API on the Vite proxy's expected port, run frontend build and local HTTP smoke checks.
- **Codex session reference or approved redacted export:** Not recorded.
- **Human review and decisions:** Keep the local import flow and synthetic sample available.
- **Files modified:** `frontend/web/src/main.tsx`; this evidence record.
- **Commands actually executed, exits and results:** `npm run build` — exit 0, TypeScript/Vite passed with 19 modules transformed. Vite page HTTP 200. `/api/v1/capabilities` through the Vite proxy reported local import enabled. Synthetic sample endpoint through Vite proxy created a 7-row test audit; it was deleted. Synthetic CSV upload through the Vite proxy created a 6-row test audit; it was deleted. `git diff --check` — exit 0, line-ending notices only.
- **Failed attempts & root-cause correction:** The frontend proxy targeted `127.0.0.1:8080` while the local API had been started on `8081`. The browser therefore could not query capabilities or reach either sample or import endpoints. The API was restarted on port 8080, and the watcher URL default/migration now agrees with the proxy.
- **Security / privacy check:** Only a repository synthetic CSV was uploaded during the proxy check. Both test audits were immediately deleted. No user statement or bank credentials were used for this check.
- **Evidence artifacts (relative paths):** `frontend/web/src/main.tsx`; this record.
- **Unresolved risks and next action:** The folder watcher remains a user-started PowerShell process. It detects local CSV file changes; it does not connect to a bank account or control UPI mandates.
