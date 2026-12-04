# FinSpect

FinSpect inspects statement CSVs for recurring spend and potential billing anomalies. Try a synthetic statement with no signup, inspect the source rows behind a finding and record your review.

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

The API binds to loopback and accepts only the bundled synthetic statement by default. To enable CSV imports on your own machine, start the jar with `--finspect.local-import=true` and run Vite on `127.0.0.1`. Inputs are limited to 1 MiB. Audit state is in memory, expires after 30 minutes, and may be evicted sooner at capacity. Refreshing the page loses the browser session token. Use the [synthetic formats](docs/01-understand/research.md) as a reference.

## Project status

See [the PRD](docs/PRD.md), [architecture](docs/ARCHITECTURE.md), [test report](docs/04-test/report.md), and [submission checklist](docs/09-final-audit.md). The [local evidence record](evidence/STAGES_01_09_LOCAL.md) lists the commands run and the remaining verification gaps.
