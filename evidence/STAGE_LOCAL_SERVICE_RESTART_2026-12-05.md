# Updated local service restart

- **Task and timestamp:** Replace existing FinSpect services, 2026-12-05T20:10:25+05:30, Asia/Kolkata.
- **Commit before/after:** Not recorded / not committed.
- **Model and reasoning effort:** GPT-6 Sol was identified by the current session instructions; reasoning effort unavailable.
- **Rationale:** Run the current working-tree API and UI on the established loopback ports.
- **Tool usage:** PowerShell process inspection, targeted process stop/start, Maven package, npm install/build, local HTTP checks.
- **Actions:** Identified and stopped the previous FinSpect Java/Vite processes only. Built the updated API with Corretto 21.0.11 using `mvn -o -B -ntp -DskipTests package` (success). `npm ci` installed 27 pinned frontend packages with zero reported vulnerabilities; `npm run build` passed (18 modules). Started public sample API on `127.0.0.1:8080`, private local-import API on `127.0.0.1:8081`, public Vite web on `127.0.0.1:5174`, and local-import Vite web on `127.0.0.1:14179`.
- **Verification:** Both `/health` routes returned HTTP 200. Both web roots returned HTTP 200. Through their web proxies, `/api/v1/capabilities` returned `localImport:false` on port 5174 and `localImport:true` on port 14179.
- **Failures and fixes:** Restricted-shell loopback requests failed; checks succeeded with approved local access. The first second Vite process exited because the project already had a dev server; relaunch with `--bypass-lock` succeeded. An initial sandbox `npm ci` stalled; the approved retry succeeded.
- **Privacy:** No personal statement or credentials were used. Services bind to loopback. Runtime diagnostics are under ignored `backend/api/target/`.
- **Remaining limitations:** No browser interaction or end-to-end import journey was run during this restart. Restarting discards prior in-memory audit sessions; browser IndexedDB case records remain.
