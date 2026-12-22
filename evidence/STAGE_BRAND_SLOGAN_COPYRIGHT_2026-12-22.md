# Brand slogan and copyright footer

- **Task ID / lifecycle stage:** Product identity polish / Build, Review
- **Timestamp (ISO 8601 + time zone):** 2026-12-22 00:47 UTC
- **Repository commit before / after:** `6ef1cf8` / not committed
- **Task goal & expected acceptance:** Show the FinSpect logo with a concise product slogan and add a useful copyright footer.
- **Selected model:** Not observable in this task record.
- **Reasoning effort:** Not observable in this task record.
- **Why chosen:** The user requested clearer product identity and footer content, with unrelated market material added only if relevant.
- **Features actually used:** Repository read, frontend edits, production build.
- **Codex session reference or approved redacted export:** Not recorded.
- **Human review and decisions:** Reuse the existing FinSpect chart mark. Use the slogan “Understand spending. Spot patterns.” and a dynamic current-year copyright. Keep footer detail focused on local statement review; no live market data is part of this product.
- **Files modified:** `frontend/web/src/main.tsx`; `frontend/web/src/style.css`; this record.
- **Commands actually executed, exits and results:** `npm run build` in `frontend/web` — exit 0; TypeScript/Vite production build succeeded.
- **Failed attempts & root-cause correction:** None.
- **Security / privacy check:** Footer contains no account or statement data.
- **Evidence artifacts (relative paths):** This record.
- **Unresolved risks and next action:** Visual review remains pending.
