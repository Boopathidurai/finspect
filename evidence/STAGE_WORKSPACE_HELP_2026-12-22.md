# Floating Quick tour and Support

- **Task ID / lifecycle stage:** Signed-in workspace help / Build, Test, Review
- **Timestamp (ISO 8601 + time zone):** 2026-12-22T07:23:39+05:30
- **Repository commit before / after:** `6ef1cf8d488393a6532f10dc42622c0efe9830ec` / uncommitted. Existing worktree changes were preserved.
- **Task goal & expected acceptance:** Keep Quick tour and Support in the bottom-right corner while scrolling. Let the user hide the bar for this login and show it again at the next login.
- **Selected model:** Codex, GPT-6 based. Exact model selection unavailable.
- **Reasoning effort:** Unavailable.
- **Why chosen:** A tab session flag survives refresh without adding a permanent account preference. Profile settings let users restore help before signing in again.
- **Features actually used:** Repository and test inspection, patch editing, PowerShell, production build, Playwright with headless Chrome, screenshot inspection and Git checks.
- **Codex session reference or approved redacted export:** Not recorded.
- **Human review and decisions:** The user selected built-in troubleshooting and privacy guidance. The first-sign-in tour prompt remains separate from the bar.
- **Files modified:** `frontend/web/src/main.tsx`, `frontend/web/src/style.css`, `frontend/web/e2e/workspace-help.spec.ts`, `README.md`, `docs/03-build/implementation.md` and this record.
- **Commands actually executed, exits and results:** In `frontend/web`, `npm run build` succeeded. A local Node harness launched Vite preview on loopback port 4198 and ran `node node_modules/@playwright/test/cli.js test e2e/workspace-help.spec.ts --config=target/workspace-help.config.ts --output=target/help-final --reporter=list`. Exit 0, 3 passed in 9.4 seconds. The temporary config inherited the repository settings with a corrected test directory and automatic server management disabled. `git diff --check -- README.md docs/03-build/implementation.md frontend/web` exited 0 with line-ending warnings.
- **Failed attempts & root-cause correction:** Before implementation, the focused Playwright run timed out waiting for Hide. The first two runs with the default preview launcher stalled in teardown and were interrupted (exit 1), including one with all three tests marked OK. Explicitly starting and closing preview in the harness produced a clean finish.
- **Security / privacy check:** Tests stubbed API calls using a synthetic profile. Support renders static guidance. The new session flag holds only a boolean marker. No new service or external data transfer.
- **Evidence artifacts (relative paths):** `frontend/web/e2e/workspace-help.spec.ts` and local, ignored `frontend/web/target/help-final/` test results and screenshots.
- **Unresolved risks and next action:** Coverage is limited to Chrome with mocked API responses, including 360×640 and 1280×800 viewports. No live account, backend integration or other browser engine was tested.
