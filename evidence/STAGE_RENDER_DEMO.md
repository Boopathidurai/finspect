# Render sample demo

- Recorded 2026-12-22T08:02:14+05:30. Base commit `5427491`. GPT-6.2 Astra. Reasoning effort unavailable.
- User requested the Render configuration and GitHub push. A single Docker service serves the Vite assets from the Spring Boot jar. The hosted image uses temporary H2 storage and disables private imports and local password recovery.
- Changed the Render Dockerfile, API configuration and recovery controller, hosted web build, sign-in guidance and README.
- Ran `npm run build:hosted` successfully. An earlier PowerShell invocation dropped the Vite mode flag. The named build script corrected this.
- Ran `mvn -o -B -ntp -pl backend/api -am package` in a fresh staging directory after Windows blocked replacement of the development jar. All 11 engine and 9 API tests passed. Confirmed the jar contains the built index page.
- Started the packaged jar on loopback with PORT=18263 and the hosted recovery and database settings. Verified health UP, the React entry page, imports disabled, and HTTP 404 for the recovery request using a synthetic address.
- Docker Desktop's Linux engine was unavailable. The Docker image build and live Render deployment remain unverified. No hosted service or paid resource was created during verification.
