# Browser statement reports

- Recorded 2026-12-23T07:33:47+05:30 during verification. Build and review, base commit 444db86. Reasoning effort unavailable.
- User selected browser processing on the Render website. The file picker reads bytes into tab memory. Papa Parse reads CSV and PDF.js extracts text with a worker bundled on the same origin. The report component uses no application API or persistent storage.
- Modified the hosted React workflow, package manifest and lockfile, documentation, and added device report, panel, PDF adapter and browser regression test.
- Installed pdfjs-dist, papaparse and the Papa Parse types. npm reported zero audit findings during installation. Built with npm run build:hosted, exit 0.
- Ran the focused Playwright device-report.spec.ts using a local Vite preview and Chrome. One test passed. It selected a synthetic CSV with two equal debits and a generated text PDF with one debit, checked totals and source descriptions, cleared both reports, and checked requests after selection. Only GET requests for bundled assets were observed.
- The report covers transaction totals and repeated debits, with exact integer arithmetic at four decimal places. Scanned or encrypted PDFs and unknown statement layouts are unsupported. PDF column extraction can be ambiguous. No live personal statement, live Render deployment or other browser engine was tested. No session export recorded.
