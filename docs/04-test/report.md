# Local verification

## Submission verification - 2026-12-24

On local `main` revision `9bce65d2ede633957a0ecc986e68fc221d86a428`, `mvn -o -B -ntp test` completed with Java 21.0.13.1 (Microsoft), Maven 3.9.6: 11 engine and 9 API tests passed, no errors/failures/skips. The compiler reported existing outputs up to date (not a clean build). `node --test tests/e2e/findings-export.test.mjs tests/e2e/recovery-ledger.test.mjs tests/e2e/rule-profile.test.mjs` passed 6 tests on Node 23.10.0; `npm run build:hosted` passed with 28 transformed modules. Existing dependencies were used. A fresh local engine benchmark on current compiled classes recorded 5,000 rows, 5 warmups, 20 timed runs, p95 208.25 ms and zero failures. Windows 11, Intel Core i3-1005G1 @ 1.20 GHz, 4 reported logical processors; CPU metadata obtained from environment/registry after CIM failed. This is a separate observation from the prior 783.19 ms baseline and excludes HTTP and browser work. Current deployed application and remote CI were not verified. See [submission release audit](../submission/RELEASE_AUDIT.md) for verification boundaries.

`npx --no-install playwright test e2e/device-report.spec.ts` used a local hosted preview and installed Chrome with mocked account endpoints. Runner printed one successful test body (3.4s) for synthetic CSV/PDF evidence and device history; teardown did not finish and the session was interrupted (exit 1). The current command is not a fully passed browser run or proof of a live deployment.

## Wrapped statement import recovery — 2026-12-17

`mvn -o -B -ntp test` passed the reactor with 11 engine tests and 7 API tests; `npm run build` passed (19 Vite modules). Synthetic PDF coverage includes wrapped transaction dates with an adjacent time fragment, dash placeholders in debit/credit columns, and trailing balance annotation text. The user-supplied selectable-text PDF was accepted by the restarted local API as 18 transactions, with 9 `balance_mismatch` warnings and 1 `rejected_row` warning. The in-memory audit was immediately deleted; transaction content and amounts were not printed or retained in the repository. This confirms that the file imports, but users must review the warnings and source rows before relying on its findings. It does not establish issuer-wide compatibility. Health reported UP, local import was enabled, and the web UI returned HTTP 200. Packaging passed with a temporary classifier because the running app held the default JAR; the POM was restored afterward. See [task evidence](../../evidence/STAGE_WRAPPED_STATEMENT_IMPORT_2026-12-17.md).

## Columnar text PDF profile — 2026-12-17

`mvn -o -B -ntp test` passed the full reactor: 8 engine tests and 7 API tests, zero failures or errors. The PDF reader tests generate in-memory synthetic PDFs and cover the columnar profile shown in the transaction sample, including wrapped descriptions, repeated page headers, optional reference values, exact debit/credit signs, and running-balance validation. `npm run build` passed the frontend TypeScript and Vite production build. `git diff --check` exited 0; Git reported only line-ending conversion notices.

The default Spring Boot repackage goal could not rename the generated API JAR to its `.original` path on Windows. Packaging succeeded after temporarily adding the `codex-run` classifier; that local POM edit was then reverted. The updated API is running at `127.0.0.1:8081` with local import enabled, and the Vite UI at `127.0.0.1:5174` returned HTTP 200. Health reported UP and the API capability reported local import enabled. No real PDF upload journey was performed. These checks do not establish support for the user's actual PDF or any specific bank issuer. The reader needs selectable text, assumes INR for this columnar layout, and cannot OCR scans or photographs. The real statement was not added to the repository or used as a fixture. See [task evidence](../../evidence/STAGE_COLUMNAR_TEXT_PDF_2026-12-17.md).

## JSON and Markdown findings reports — 2026-12-16

On the current working tree, `node --test tests/e2e/findings-export.test.mjs tests/e2e/recovery-ledger.test.mjs tests/e2e/rule-profile.test.mjs` passed six tests. `npm run build` passed TypeScript and Vite production compilation. `mvn -B -ntp -o test` passed 14 tests (7 engine, 7 API), and `mvn -B -ntp -o -DskipTests package` succeeded. `git diff --check` exited 0 with line-ending conversion notices.

The Playwright export journey was attempted against the packaged API. It could not launch because the configured Chromium headless executable is absent from the Playwright cache; no browser assertions ran. The run was stopped after teardown hung. Browser-level export verification remains pending. See [the task evidence](../../evidence/STAGE_P1_REPORT_EXPORTS_2026-12-16.md).

## Local combined-audit and mapping continuation — 2026-12-05

`node --test tests/e2e/findings-export.test.mjs tests/e2e/recovery-ledger.test.mjs` passed three tests after adding statement numbers to exported source evidence.

With Corretto 21.0.11 selected for Maven, `mvn -o -B -ntp test` passed after the combined-import, generic-mapping and request-boundary changes: 7 engine tests and 7 API tests, zero failures/errors. Engine scenarios now exercise explicit semicolon/split-column mapping and recurrence; API tests exercise authenticated overlapping imports, mapped import denial in sample mode, and local Host/Origin rejection. An isolated frontend copy completed `npm ci` (27 packages, zero npm advisories) and `npm run build` (TypeScript/Vite, 18 modules). `git diff --check` exited 0 with line-ending notices only. A Python OpenAPI YAML parse attempt could not start the WindowsApps `python.exe` shim, so schema parsing was not verified.

These checks do not cover a live browser journey for adding or mapping a second statement, a deployed proxy/security flow, blank-reference overlap ambiguity, or independently verified issuer formats.

## Understand-gap implementation update — 2026-12-05

The Java 21 command `mvn -o -B -ntp test` passed after adding preamble and quoted-multiline CSV parsing, semi-annual cadence, the synthetic bank-style fixture, and authenticated active-audit deletion. The reactor ran 7 engine and 4 API tests with zero failures or errors. An initial Maven attempt used JDK 19 and failed with `release version 21 not supported`; the passing command set `JAVA_HOME` to installed Corretto 21.0.11. `npm run build` could not start because TypeScript was not installed in the shared frontend directory. `npm ci` there failed with a Windows `EBUSY` lock. An isolated temporary `npm ci` produced no result within the verification interval and was interrupted. Frontend compilation for the new wipe control therefore remains unverified.

The checked-in tests exercise five synthetic CSV layouts, two synthetic PDF text prototypes, exact signed amounts, Indian grouping, month-end schedules, rule evidence, refunds, reversal suppression, repeat and overlapping imports, account/currency isolation, and hosted upload denial. PDF checks cover unknown and empty/scanned-like input, signature validation and the 10-page cap. The PDF prototypes are not issuer-verified. See the [edge-case inventory](../01-understand/edge-cases.md) for the broader test scope.

On an isolated workspace copy, `mvn -B -ntp -o package` succeeded with Corretto 21.0.11 (six tests, zero failures, zero errors). The frontend also built from an isolated copy via `npm ci` and `npm run build`. The packaged API passed `node tests/e2e/smoke.mjs`, including case review, exact-decimal refund terms, threshold updates, audit isolation and upload denial. Compose configuration validated, but the Docker Desktop engine was unavailable for a container startup test.

The Playwright scenario reached the Reviewed state and captured the [synthetic dashboard](../../evidence/assets/sample-audit.png). The first successful scenario run exceeded its 90-second global timeout during teardown. A rerun with a separately managed Vite preview and headless Edge exited successfully with one passed test (1.2 minutes).

## Continuation verification — 2026-12-05

After configuring Microsoft OpenJDK 21.0.13.1 for this Windows machine, `mvn -B -ntp -o test` passed with six tests and no failures or errors. An isolated frontend copy completed `npm ci` (27 packages, zero reported vulnerabilities) and `npm run build`; Vite emitted font-resolution warnings because the temporary verification copy included `src/` but not `public/`. An isolated `mvn -B -ntp -o -DskipTests package` also succeeded. Packaging from the shared workspace failed when Windows could not rename its existing API JAR. The new IndexedDB persistence Playwright journey and HTTP smoke/evaluation were not run in this continuation.

The findings export module has a Node test for evidence fields and formula-like values. `node --test tests/e2e/findings-export.test.mjs` passed on Node 23.10.0. The GitHub workflow runs the same check on Node 24.

Findings export verification update: the isolated `npm ci` and `npm run build` completed successfully after including the checked-in `public/` assets; Vite transformed 17 modules with no font warnings. The export test passed (one test, zero failures). The Playwright file-download journey is checked in but not yet executed against a live API/browser.

The verified-recovery ledger uses exact minor-unit arithmetic. `node --test tests/e2e/findings-export.test.mjs tests/e2e/recovery-ledger.test.mjs` passed three tests covering formula safety, source evidence, credit bounds, currency precision, zero rejection, exact summation of partial credits, and separate export columns. An isolated `npm ci` installed 27 packages with zero reported vulnerabilities, and `npm run build` passed with 18 modules transformed. The Playwright persistence journey is checked in but has not been executed against a live API/browser.

The constrained PDF module adds two synthetic text-layout prototypes, exercised with generated in-memory PDFs only. Final `mvn -o -B -ntp test` on Microsoft OpenJDK 21.0.13.1 passed 11 tests (0 failures/errors), including direct local API import, canonical exact money/sign parsing, multi-page extraction, page limit, unknown/no-text rejection and hosted import denial. An isolated temporary frontend copy completed `npm ci` (0 npm advisories) and `npm run build` (18 modules). Apache PDFBox 3.0.8 was checked against its upstream security table; a full Maven transitive dependency scan and live-browser PDF upload journey remain pending.

The UI coverage update adds a transaction register with search/direction filters, a case desk and findings filters, format/privacy guidance, watcher setup, CI target visibility, and responsive navigation. `npm run build` passed in an isolated workspace copy (18 modules). `npx playwright test e2e/dashboard.spec.ts` passed (1 test) against the current loopback API and Chrome. The older combined browser journey was also attempted but timed out because its response fixture did not expose the injected recovery credit; the separate dashboard journey verifies the new views and filters. No API/backend source files were changed in this UI task.

## 5,000-row engine benchmark

Direct `javac` / `java` run of `dev.finspect.engine.EngineCheck benchmark` with Corretto 21.0.11 on the Windows development host (Intel64 Family 6 Model 126 Stepping 5). A deterministic in-memory fixture generated 5,000 unique merchant debit rows. The timed region includes UTF-8 parsing, normalization and rule evaluation. It excludes HTTP and browser work.

After `mvn test`, reproduce the benchmark from the repository root on Windows:

```powershell
java -cp "backend/engine/target/classes;backend/engine/target/test-classes" dev.finspect.engine.EngineCheck benchmark
```

| Rows | Warmups | Measured runs | p95 | Failures |
| --- | --- | --- | --- | --- |
| 5,000 | 5 | 20 | 783.19 ms | 0 |

## Synthetic scenario evaluation

`node tests/e2e/evaluate.mjs` processed 5,000 generated rows in ten statements through the local HTTP import API. Each label records whether a rule should fire anywhere in a statement.

| Rule | True positives | False positives | False negatives | True negatives |
| --- | --- | --- | --- | --- |
| Price drift | 5 | 0 | 0 | 5 |
| Possible duplicate | 3 | 0 | 0 | 7 |
| Post-cancellation debit | 6 | 0 | 0 | 4 |
| Expected refund shortfall | 4 | 0 | 0 | 6 |

Precision and recall were 100% for each rule on these ten designed scenarios. Independent holdout testing, row-level accuracy, full edge-case coverage and accessibility audits remain pending.
