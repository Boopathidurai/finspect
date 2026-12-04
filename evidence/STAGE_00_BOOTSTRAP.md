# Stage 0 — Bootstrap evidence draft

- **Task ID / lifecycle stage:** Stage 0 / foundation
- **Timestamp (ISO 8601 + time zone):** 2026-12-03T06:17:21+05:30 (Asia/Calcutta)
- **Repository commit before / after:** unavailable; this starter directory has no `.git` repository.
- **Task goal & expected acceptance:** Create the initial runnable Maven engine/API reactor and React/Vite frontend, provide a safe README/configuration baseline, and attempt the stage smoke checks.
- **Selected model:** GPT-6 (exact deployed model identifier not exposed in the session UI).
- **Reasoning effort:** unavailable in the session UI.
- **Why chosen:** Not observable; no selection rationale was exposed.
- **Features actually used:** Read repository files; consulted official Spring Boot, Maven, Vite, and React release documentation; edited local workspace files; attempted Maven verification. No external repository or account was accessed.
- **Codex session reference or approved redacted export:** not available.
- **Human review and decisions:** No additional human decisions recorded during this task.
- **Files modified:** `README.md`, `.gitignore`, `.env.example`, `pom.xml`, `packages/engine/pom.xml`, engine identity class and test, `apps/api/pom.xml`, API application, health controller and smoke test, `apps/web/package.json`, `apps/web/package-lock.json`, `index.html`, `tsconfig.json`, `vite.config.ts`, `src/main.tsx`, `src/style.css`, this evidence record.
- **Commands actually executed, exits and results:**
  - `mvn -version` — exit 0; Maven 3.9.6 runs on Java 19.0.2 (not the Java 21 project target).
  - `node --version` — exit 0; Node v23.10.0.
  - `npm --version` — exit 0; npm 10.9.2.
  - `mvn test` — exit 1; Maven could not write its default cache under `<user-home>\.m2` due to filesystem access denial.
  - `mvn "-Dmaven.repo.local=<workspace>\.m2\repository" test` — exit 1; Maven Central hostname resolution failed in the sandbox before dependency resolution.
  - `mvn "-Dmaven.repo.local=..." test` with the normal project release target 21 — exit 1; the active compiler is JDK 19 and reported `release version 21 not supported`.
  - `npm install --prefix apps/web` from the repository root — exit 1; npm looked for a root `package.json`, which is intentionally absent.
  - `npm install` from `apps/web` — first attempt exit 1 because pinned `@types/react-dom@19.3.1` did not exist. The pin was corrected to 19.3.0 after checking the package registry.
  - `npm install` from `apps/web` after correction — exit 0; 24 packages added, audit reported 0 vulnerabilities.
  - `npm run build` from `apps/web` — first attempt exit 1 while installation was incomplete (`tsc` unavailable); final rerun exit 0, Vite 8.4.1 produced the production bundle.
  - A Java 19 override Maven run initially failed first on dependency DNS and then on an unavailable `TestRestTemplate` class. A live-server test attempt using the JDK HTTP client started Spring Boot but stalled awaiting a local HTTP response and was interrupted. The final API smoke test checks the `/health` route annotation and fixed controller response without claiming an HTTP integration test.
  - `mvn "-Dmaven.repo.local=<workspace>\.m2\repository" "-Dmaven.compiler.release=19" test` — final exit 0; reactor order was root, engine, API; engine test 1/1 passed and API health-controller smoke test 1/1 passed. This is a Java 19 compatibility run, not the required Java 21 build.
- **Failed attempts & root-cause correction:** Maven's default cache is outside the writable workspace; a workspace-local cache was used. Registry access was unavailable in the sandbox, and dependency downloads succeeded only after an escalated Maven/npm retry. The active JDK is below the declared Java 21 target; overriding the compiler release allowed a compatibility smoke run only. The unavailable `@types/react-dom` pin was corrected, and an API test initially built around a Boot test client was replaced with a direct, deterministic controller smoke check after the live-server request stalled.
- **Security / privacy check:** No financial data or credentials were added. The web baseline does not upload or process statements and uses no external font or asset requests. `.env` files are ignored while `.env.example` contains only local non-secret defaults. `/health` returns fixed service/module names only.
- **Evidence artifacts (relative paths):** `evidence/STAGE_00_BOOTSTRAP.md`; official docs consulted: [Spring Boot system requirements](https://docs.spring.io/spring-boot/system-requirements.html), [Apache Maven downloads](https://maven.apache.org/download.cgi), [Vite guide](https://vite.dev/guide/), [React versions](https://react.dev/versions).
- **Unresolved risks and next action:** Install/use JDK 21 and rerun the unmodified `mvn test` command. The Maven test suite passed only with the explicit Java 19 compiler override; the live HTTP health endpoint was not verified by an integration test. npm install and production build both passed.

## Java 21 and local backend follow-up

- **Timestamp:** 2026-12-04T06:25:48+05:30 (Asia/Calcutta), from the backend startup log.
- **Task:** Set up JDK 21 for the Windows user and run the API with the engine in the reorganized monorepo.
- **Model and reasoning effort:** GPT-6.2-sol. Reasoning effort unavailable.
- **Commit:** Unavailable. No commit made.
- **Tools and rationale:** Used PowerShell, Maven, and local HTTP requests to verify the actual JDK, build, and running API. Downloaded the Windows x64 JDK from the official Microsoft distribution and saved user-level `JAVA_HOME` and `PATH`.
- **Commands and results:** `javac -version` and `mvn -version` reported Microsoft OpenJDK 21.0.13.1. `mvn -B -ntp "-Dmaven.repo.local=<temporary cache>" -pl backend/api -am clean package` passed with release 21. The engine and API ran one test each with no failures. The executable JAR started on `127.0.0.1:8080` using Java 21.0.13.1. A live GET of `/health` returned `{"status":"ok","engine":"finspect-engine"}`.
- **Failure and fix:** The first Java 21 clean failed because the Java 19 API process held the JAR open. The retry stopped that process before cleaning and started the rebuilt JAR.
- **Privacy:** The API was bound to localhost. The check sent no financial data or credentials.

## Local repository initialization

- **Timestamp:** 2026-12-04T06:31:22+05:30 (Asia/Calcutta).
- **Task:** Create the local Git repository and commit the FinSpect monorepo on `main`.
- **Model and reasoning effort:** GPT-6.2-sol. Reasoning effort unavailable.
- **Git history:** No preceding commit. The SHA of the commit containing this record can be obtained with `git log -1`.
- **Tools and rationale:** Used PowerShell and Git to initialize the repository and review the staged files. A sandbox permission error writing `.git` required an approved retry. Git's whitespace check flagged existing Markdown hard breaks in the stage prompts, which were preserved.
- **Privacy:** Redacted machine-specific paths from this record and checked that generated outputs, dependency directories, and local environment files were excluded.
