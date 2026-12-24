# FinSpect

**Build with Codex submission:** see the [judge-facing submission package](docs/submission/README.md), [Codex evidence pack](evidence/CODEX_EVIDENCE_PACK.md), and [release verification](docs/submission/RELEASE_AUDIT.md). The author supplied [the deployed application URL](https://finspect.onrender.com/); follow the audit for outstanding live and public-access checks. Use synthetic data for the public demonstration.

FinSpect inspects statement CSVs for recurring spend and potential billing anomalies. Sign in to try the synthetic statement, inspect the source rows behind a finding, and record your review. **Wipe active session** clears the current audit from API memory; saved browser case records are cleared separately.

## Repository layout

- `frontend/web`: accessible React, TypeScript, and Vite application.
- `backend/api`: Spring Boot HTTP API and service boundary.
- `backend/engine`: plain Java library, independent of Spring, HTTP, and database frameworks.
- `docs`, `prompts`, and `evidence`: project design, staged work, and honest execution records.

The API depends on the engine through the root Maven reactor. The engine has no API or Spring dependencies. Public examples and fixtures must be synthetic only. Do not upload real statements to a remotely hosted service.

## Prerequisites

- JDK 21
- Maven 3.6.3 or newer
- Node.js 20.19+ or 22.12+ and npm

The versions above are build prerequisites, not claims that every combination has been exercised. The frontend pins React 19.3.0, Vite 8.4.1, TypeScript 5.9.3, and `@vitejs/plugin-react` 6.3.1. The Java build pins Spring Boot 4.2.0 and Maven Compiler Plugin 3.14.1.

Run `mvn -version` to confirm Maven is using JDK 21. If Maven reports an older JDK, set `JAVA_HOME` to the JDK 21 installation in the current shell before building.

## Build and smoke checks

From the repository root:

```powershell
mvn test
```

This builds the engine before the API and runs the synthetic engine and controller tests. Start the API with:

```powershell
mvn -pl backend/api -am package
java -jar backend/api/target/api-0.1.0-SNAPSHOT.jar
```

Then request `http://localhost:8080/health`. The response contains only fixed service/module status.

Build the frontend:

```powershell
cd frontend/web
npm ci
npm run build
npm run dev -- --host 127.0.0.1
```

Open the Vite URL and select **Load sample statement**. The browser uses Vite's same-origin API proxy. With the API running, run `node tests/e2e/smoke.mjs` from the root to check the sample workflow over HTTP. To run the synthetic stack with Docker, use `docker compose up --build` and open http://127.0.0.1:4173.

With the API running and the frontend built, run `npx playwright install chromium` and `npx playwright test` from `frontend/web` for the browser journey. The test starts its own Vite preview server on port 4173.

## Local configuration and privacy

The five synthetic CSV layouts accept up to 39 preamble records before a known header and quoted multiline fields. Unknown but recognizable CSV headers can also be mapped automatically for date, description, signed amount or debit/credit columns, reference, currency, and account. The invented example in `datasets/synthetic/bank-style-preamble.csv` does not establish issuer compatibility.

In local-import mode, choose **Map another CSV layout** to select a header line, delimiter, date format and column roles for an unfamiliar UTF-8 CSV. Signed amounts use negative debit and positive credit; split debit/credit columns must contain nonnegative values. If currency or account columns are absent, enter an explicit default currency and local account label. Mapping does not validate an issuer or infer ambiguous dates. Imported rows are limited to the chosen statement and format; review warnings and source rows before relying on a finding.

The API binds to loopback and accepts only the bundled synthetic statement by default. The home screen keeps **Synthetic demo** available and shows **Analyze my statement locally** when the API reports local-import mode. To enable private imports on your own machine, start the jar with `--finspect.local-import=true` and run Vite on `127.0.0.1`; then refresh the page and select the local mode before starting an audit. Up to ten CSV/PDF inputs can be added to one active audit; each file is limited to 1 MiB and the combined audit to 10,000 accepted rows. CSV upload first auto-detects common headers, separators, dates, and amount columns; optional advanced mapping remains available if needed. Automatic mapping does not verify a bank or issuer format. PDFs are limited to 10 pages and include two pipe-delimited prototypes plus columnar text-table profiles for selectable-text statements; wrapped transaction cells, `dd-MMM-yy` dates, numeric day/month/year dates, and dash placeholders in debit/credit cells are supported. Scanned PDFs still need a CSV export. No issuer format has been verified. Columnar PDF layouts without a currency column assume INR. Audit state is in memory, expires after 30 minutes, and may be evicted sooner at capacity. Refreshing the page loses the browser session token. Use the [synthetic formats](docs/01-understand/research.md) as a reference.

The CSV request body is parsed in memory and is not written to disk. Parsed rows remain in the bounded, in-memory audit for up to 30 minutes so the UI can show evidence and apply user-supplied terms. Case decisions (Reviewed, Confirmed, Legitimate, Unresolved, Dismissed, or Resolved), cancellation/refund terms, and user-recorded recoveries are saved in this browser's IndexedDB, alongside stable pseudonymous transaction/finding digests; a digest is a matching key, not an anonymization guarantee. Statement files, merchant descriptions, account identifiers and UPI IDs are not written to that case store. These case records may still reveal personal financial decisions. Use **Local case privacy → Clear saved local case records** in the audit screen to remove them from this browser.

FinSpect requires an account before opening the synthetic demo or importing statements. The sign-in screen supports registration, sign-in, password visibility, profile editing, logout, and password recovery. Registration requires a name, email, and password with at least 12 characters; the backend stores salted PBKDF2 hashes. Audit API routes also require a valid account session. Password recovery uses a one-time six-digit code shown in the local browser because no email delivery service is configured; it expires after 10 minutes and changing the password invalidates existing sessions. Keep the API bound to loopback and do not expose this local recovery flow as a public service. Accounts and account-scoped analysis history are stored in file-backed H2 at `data/finspect.mv.db`, configurable through `FINSPECT_DB_URL`, `FINSPECT_DB_USER`, `FINSPECT_DB_PASSWORD`, and `FINSPECT_DB_DRIVER`. History snapshots include parsed dates, amounts, normalized merchants, findings, and review statuses, but not uploaded statement files or raw descriptions. Use **Analysis history** to reopen or delete a saved review. Account sessions, recovery codes, and active audits remain in API memory, so restarting the API clears those while saved history remains. Case decisions and user-recorded recoveries are saved separately in this browser's IndexedDB.

On first sign-in, FinSpect offers a tour of analysis modes, statement import, and finding review. You can skip it or replay it from **Quick tour** in the bottom-right corner. **Support** includes troubleshooting tips, privacy guidance, and a Help desk link that opens your email app. Keep statements, account numbers, passwords, and recovery codes out of support emails. Select **×** on the bar to hide it until your next sign-in, even if you refresh the tab. To restore it sooner, select your initials and choose **Show quick tour and support**. Tour completion is saved in browser local storage per account email. The bar’s visibility uses only a flag in tab session storage.

The recurring-spend page includes a six-month debit-count chart based on the imported transaction dates. **UPI mandate watch** lets you manually mark a recurring pattern for checking, confirmed in your bank/UPI app, or not a mandate; it does not read, create, pause, or cancel mandates. Under **Automatic loading**, configure a local CSV folder, loopback API URL, and polling interval, then copy and run the PowerShell watcher command. The browser does not start the watcher by itself.

Findings can be exported as client-side CSV, JSON, or Markdown reports with case status, explanations, limitations, source transaction evidence, and user-recorded recoveries kept separate from potential amounts. CSV formula-like cells are escaped before download. Reports omit raw descriptions and account identifiers; JSON retains monetary values as exact decimal strings. Recovery entries require a user-selected credit and attestation; FinSpect does not independently infer refund causality.

“Analyze my statement locally” means selecting a statement file downloaded by the user and processing it locally in opt-in loopback mode. It does not connect to a bank or synchronize transactions continuously. No statement data is sent to an external service by this import flow. Never upload real statements to a remotely hosted instance. CSV import automatically recognizes common transaction date, description, debit, credit, reference, currency, and account headings, including quoted multiline descriptions. Review warnings and source rows because issuer-specific formats have not been validated; advanced mapping is available as a fallback. PDF reading supports two documented prototypes and constrained columnar text layouts with transaction/value dates or split transaction-date headings. It uses transaction date rather than value date, combines wrapped descriptions, and assumes INR when there is no currency column. Review accepted rows and balance warnings before relying on findings. Scanned/image PDFs require a CSV export; OCR is not supported. If an unsupported bank PDF is rejected, download the bank's CSV export and try the regular statement upload before using **Advanced CSV options**.

Price-rule settings can be exported and imported as a versioned JSON profile for the active audit. The profile contains only the price-increase threshold and minimum INR increase; it contains no transactions or finding evidence.

### PDF boundary

PDF import runs locally and accepts two pipe-delimited prototypes plus a columnar text-table profile with `TRANS DATE`, `VALUE DATE`, `BRANCH`, `REF/CHQ.NO`, `DESCRIPTION`, `WITHDRAWS`, `DEPOSIT`, and `BALANCE` headings. These profiles are not verified bank/issuer support. The columnar profile reads transaction date (not value date), combines wrapped description lines, interprets withdrawals as debits and deposits as credits, checks running-balance changes, and assumes INR. Review warnings and parsed rows. Scanned/image PDFs, OCR, encrypted PDFs, unknown layouts, more than 10 pages, and files over 1 MiB are unsupported. Each PDF is capped at 250,000 extracted characters and 5,000 rows.

## Stage 8 automation

The scheduled GitHub Actions verification is part of the MVP lifecycle. It runs the synthetic regression suite and fails if any rule's precision drops below 90% or recall below 85%. The labels are designed synthetic scenarios, not a real bank-statement dataset or an independent accuracy claim. Remote runs require GitHub Actions to be enabled.

For optional local product automation, start the API in explicit local-import mode and launch the watcher against a folder you control:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/watch-statement-folder.ps1 -Directory 'C:\FinSpect\Incoming'
```

The watcher accepts only a loopback API, monitors new or changed CSV files up to 1 MiB, and reports finding counts/rule IDs without printing filenames or transaction details. It sends files only to the local API. It does not send email or create a persistent watcher log. Stop it with Ctrl+C. Statements remain in the folder you selected; FinSpect does not copy or archive them.

## Project status

See [the PRD](docs/PRD.md), [architecture](docs/ARCHITECTURE.md), [test report](docs/04-test/report.md), and [submission checklist](docs/09-final-audit.md). The [local evidence record](evidence/STAGES_01_09_LOCAL.md) lists the commands run and the remaining verification gaps.
# Render sample demo

Create one Docker Web Service from the repository root on branch `main`. Set Dockerfile Path to `./Dockerfile.render`, select Free compute, and use `/actuator/health` as the health check. Leave Root Directory blank. Open the service URL and sign in with disposable demo credentials.

Select **Analyze my file** for an on-device report, or **Load sample statement** for the synthetic API workflow. The browser reads one UTF-8 CSV or selectable-text PDF, totals debits and credits per currency, and groups identical debits with source row references. Select a currency before choosing the file if the statement omits currency. Check the skipped-row count and amounts against the original, especially for PDF tables. Reports stay in tab memory by default. **Save on this device** stores parsed transactions and findings in browser IndexedDB. Open or delete them under **Saved on this device** in the file analysis view. Clearing the view keeps any saved copy. Personal files and reports are excluded from server history. Limits are 1 MiB, 10 PDF pages, and 10,000 data rows. Scanned PDFs, locked PDFs, and unfamiliar layouts require a CSV export.

The on-device report opens with debit and credit summary cards, review counts, a currency-specific chart of the last six observed transaction months, and separate billing anomaly and monthly recurrence panels. Use the searchable, filterable transaction register to inspect source rows or expand original bank narrations. Display labels are shortened for readability only; matching rules still use original descriptions. Currency and date settings apply to the next imported file. Choose the printed date order for numeric day-first or month-first dates. Same-day equal debits with distinct references are possible duplicate charges. Shared or missing references are flagged for row review. A monthly price increase requires a debit more than 10% above the median of three prior monthly charges. Each result includes the rule and source rows. Use **Download full report (JSON)** to save all findings, monthly patterns, totals, and parsed rows locally.

The browser CSV parser recognizes both `TRANS DATE, VALUE DATE, BRANCH, REF/CHQ.NO, DESCRIPTION, WITHDRAWS, DEPOSIT, BALANCE` and `Txn Date, Particulars / Narration, Ref / Chq No., Withdrawal (Dr), Deposit (Cr), Balance (INR)` headings. It uses transaction date, ignores the running balance as an amount, and preserves references for duplicate-charge checks. A currency-qualified balance heading supplies the statement currency when no currency column is present; otherwise select the currency if omitted. Two-digit years in named-month dates (or an explicitly selected numeric date order) are interpreted as 2000–2099. These layouts are covered by synthetic regression tests, not certification against specific bank exports.
