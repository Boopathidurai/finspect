# FinSpect

FinSpect is a privacy-first, explainable inspector for recurring spend and billing anomalies. This repository contains a runnable foundation; it does not connect to banks, decide fraud, or cancel subscriptions.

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

## Build and smoke checks

From the repository root:

```powershell
mvn test
```

This builds the engine before the API and runs the engine identity check plus the API `/health` smoke test. Start the API with:

```powershell
mvn -pl backend/api -am package
java -jar backend/api/target/api-0.1.0-SNAPSHOT.jar
```

Then request `http://localhost:8080/health`. The response contains only fixed service/module status.

Build the frontend:

```powershell
cd frontend/web
npm install
npm run build
npm run dev -- --host 127.0.0.1
```

The initial page is a static accessible shell. Its sample action is intentionally disabled until sample data is implemented in a later stage.

## Local configuration and privacy

`.env.example` contains non-secret local defaults. Copy it to `.env` only when local configuration is needed; `.env` files are ignored. Never commit credentials, real financial statements, account numbers, or personal transaction details. The current web shell does not upload or process statement data.

## Project status

See [the PRD](docs/PRD.md), [architecture](docs/ARCHITECTURE.md), and [implementation plan](docs/IMPLEMENTATION_PLAN.md). Stage evidence is recorded under `evidence/`; environment limitations and unrun commands must remain explicit.
