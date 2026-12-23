# On-device discrepancy review
- Build and review at 2026-12-23T08:03:53.6151294+05:30, based on 6d6aa09. GPT-6.2 Astra. Reasoning effort unavailable.
- User requested visible discrepancies for statements on Render. Added labeled rose price-change, amber same-day repeat and indigo recurrence cards. Price differences use the existing exact decimal calculations. Inspecting a finding focuses and filters the transaction register.
- Optional browser IndexedDB records include parsed rows and findings, organized by account email. Users can reopen and delete them on the same trusted device.
- Modified device-panel, device-report, device-history, main, stylesheet, README and focused browser test.
- npm run build:hosted succeeded. Chrome Playwright device-report.spec.ts passed in 6.5 seconds against local preview with mocked account endpoints. Verified price delta, evidence filter, save/open/delete, CSV and PDF, and request restrictions. No live deployment or cross-browser tests performed.
