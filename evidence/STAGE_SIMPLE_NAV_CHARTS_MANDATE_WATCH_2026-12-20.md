# Simplify navigation and local account review

- **Task ID / lifecycle stage:** User-friendly workflow / Build, Test, Review, Document
- **Timestamp (ISO 8601 + time zone):** 2026-12-20 10:48 Asia/Kolkata
- **Repository commit before / after:** `0558721164b4e8f2a3b498420571e5348a91d3b9` / not committed
- **Task goal & expected acceptance:** Put compact icon switches in the top-right, add a simple chart to the audit, simplify the home screen, provide UPI mandate review choices, and make local CSV folder loading configurable.
- **Selected model:** Not observable in this task record.
- **Reasoning effort:** Not observable in this task record.
- **Why chosen:** The user asked for simpler pages, charts, UPI mandate options, and configurable automatic bank data loading.
- **Features actually used:** Repository read, UI and CSS edits, documentation edit, and frontend production build.
- **Codex session reference or approved redacted export:** Not recorded.
- **Human review and decisions:** Keep synthetic demo and local statement modes. Treat mandate state as user-confirmed information and keep all data loading local.
- **Files modified:** `frontend/web/src/main.tsx`; `frontend/web/src/style.css`; `docs/03-build/implementation.md`; this evidence record.
- **Commands actually executed, exits and results:** `npm run build` — exit 0; TypeScript and Vite passed with 19 modules transformed. Browser layout verification was not completed because the selected Chrome window was an unrelated stale localhost tab.
- **Failed attempts & root-cause correction:** None recorded.
- **Security / privacy check:** No bank connector was added. Watcher folder/API/poll settings and mandate review choices are stored in browser local storage; mandate choices are keyed by opaque source IDs rather than merchant names. The generated watcher command processes local CSV files via the loopback API; the user must start it in PowerShell. Mandate choices do not alter bank-side settings.
- **Evidence artifacts (relative paths):** `frontend/web/src/main.tsx`; `frontend/web/src/style.css`; `docs/03-build/implementation.md`.
- **Unresolved risks and next action:** The watcher is configured in the UI but is not launched automatically by the browser; it requires running the copied command. Mandate tracking is manual and does not verify mandate state with a bank or UPI provider. Browser layout verification remains pending.
