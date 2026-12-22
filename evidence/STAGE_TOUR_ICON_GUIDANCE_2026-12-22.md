# Show the FinSpect controls in the tour

- **Task ID / lifecycle stage:** Icon-based first-time guidance / Build, Review
- **Timestamp (ISO 8601 + time zone):** 2026-12-22 00:47 UTC
- **Repository commit before / after:** `6ef1cf8` / not committed
- **Task goal & expected acceptance:** Explain each visible top-bar and audit-navigation icon in the first-time tour, with icon and plain-language label.
- **Selected model:** Not observable in this task record.
- **Reasoning effort:** Not observable in this task record.
- **Why chosen:** The user asked for the new-user tour to show what each icon does.
- **Features actually used:** Repository read, frontend edits, production build.
- **Codex session reference or approved redacted export:** Not recorded.
- **Human review and decisions:** Tour steps show the mode selectors, six audit navigation icons, account initials avatar, and quick-tour help button. The existing skip and replay controls remain.
- **Files modified:** `frontend/web/src/main.tsx`; `frontend/web/src/style.css`; this record.
- **Commands actually executed, exits and results:** `npm run build` in `frontend/web` — exit 0; TypeScript/Vite production build succeeded.
- **Failed attempts & root-cause correction:** None.
- **Security / privacy check:** Tour text uses no statement data and stores only the browser-local completion marker already used by onboarding.
- **Evidence artifacts (relative paths):** This record; frontend build output in the Codex session.
- **Unresolved risks and next action:** Browser visual review remains pending.
