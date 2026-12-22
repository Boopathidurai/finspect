# Logout returns to sign in

- **Task ID / lifecycle stage:** Logout UI state / Build, Review
- **Timestamp (ISO 8601 + time zone):** 2026-12-22 00:34 UTC
- **Repository commit before / after:** Not recorded / not committed
- **Task goal & expected acceptance:** Logging out clears the account and audit view and returns directly to the default sign-in screen.
- **Selected model:** Not observable in this task record.
- **Reasoning effort:** Not observable in this task record.
- **Why chosen:** The user requested the login page as the default post-logout view.
- **Features actually used:** Source edit and frontend production build.
- **Codex session reference or approved redacted export:** Not recorded.
- **Human review and decisions:** Reset auth view to sign-in and clear recovery state when logging out.
- **Files modified:** `frontend/web/src/main.tsx`; this record.
- **Commands actually executed, exits and results:** `npm run build` in `frontend/web` — exit 0, TypeScript/Vite build succeeded. Tests were not run.
- **Failed attempts & root-cause correction:** None.
- **Security / privacy check:** Logout removes the account bearer token from browser session storage and clears the in-memory audit view.
- **Evidence artifacts (relative paths):** Frontend build output in this Codex session.
- **Unresolved risks and next action:** None for this UI state change.
