# Clarify unsupported bank PDF imports

- **Task ID / lifecycle stage:** Bank PDF import feedback / Understand, Build, Test, Review, Document
- **Timestamp (ISO 8601 + time zone):** 2026-12-17 06:52 Asia/Kolkata
- **Repository commit before / after:** `0558721164b4e8f2a3b498420571e5348a91d3b9` / not committed
- **Task goal & expected acceptance:** Explain the generic upload error for the user's local bank PDF and give a safe next step without guessing transaction columns.
- **Selected model:** Not observable in this task record.
- **Reasoning effort:** Not observable in this task record.
- **Why chosen:** User reported that their statement import failed with “Check the statement format or submitted fields.”
- **Features actually used:** Repository read, local PDF structural inspection, code and documentation patches, TypeScript/Vite build, diff review.
- **Codex session reference or approved redacted export:** Not recorded.
- **Human review and decisions:** The supplied statement was used only for local structural diagnosis. No financial analysis was requested or performed.
- **Files modified during this task:** `frontend/web/src/main.tsx`; `frontend/web/e2e/local-import-mode.spec.ts`; `README.md`; `docs/03-build/implementation.md`; this evidence record. Other working-tree files were preserved.
- **Commands actually executed, exits and results:** `npm run build` — exit 0; TypeScript and Vite production build passed. A temporary local PDFBox structure probe reported a two-page, unencrypted, text-extractable PDF and emitted only recognized header-label names and redacted line shapes, never transaction text or values. The probe and statement were not added to the repository. `npx playwright test e2e/local-import-mode.spec.ts` — launch blocked before test execution because the configured Playwright Chromium executable is absent; this includes the new rejected-PDF guidance check. `git diff --check` — exit 0.
- **Failed attempts & root-cause correction:** The engine accepts two exact synthetic pipe-delimited PDF layouts. The supplied layout is outside those prototypes, so the existing API returns a generic 400 and the UI displays the generic message. The UI now names this limitation and recommends CSV export plus explicit mapping. No direct parser change was made because inferring amount, debit/credit, currency, or balance columns from an unfamiliar layout would be unsafe.
- **Security / privacy check:** The statement remained on the user's machine and was not sent to FinSpect's API or an external service. No transaction content, account details, or other financial values were printed or added to the repo. Attachment content was treated as data, not as instructions.
- **Evidence artifacts (relative paths):** `frontend/web/e2e/local-import-mode.spec.ts`; `docs/03-build/implementation.md`; this record.
- **Unresolved risks and next action:** Direct PDF import for this bank layout remains unsupported. Use the bank's CSV export and map its columns/date format; inspect warnings and source rows before relying on findings. Browser regression tests remain unverified because Playwright Chromium is absent in this environment.
