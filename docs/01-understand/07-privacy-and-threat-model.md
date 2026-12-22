# 07 — Privacy Principles & STRIDE Threat Model

**Status:** This is a proposed threat-control checklist for the broader product. It is not an assertion that every listed control is implemented. Current protections and open security gates are tracked in the [PRD](../PRD.md) and [ADR 0002](../adr/0002-synthetic-mvp-scope.md). Reassess this model before any external deployment or issuer-format claim.

## 1. Privacy-by-Design Principles
1. **Local Execution First**: The entire backend and frontend run locally on the user's machine (`127.0.0.1`), requiring zero internet connectivity once built.
2. **Ephemeral by Default**: Raw statements, canonical transactions, and findings exist strictly in volatile RAM for the active session. Closing/wiping the session or stopping the server destroys all financial data.
3. **Data Minimization**: Extract only fields required for auditing. Never request or store PAN, Aadhaar, passwords, full card numbers, or netbanking credentials.
4. **Zero-Leak Observability**: Application logs, health checks, and error responses must never include raw narrations, UPI VPAs, counterparty names, account numbers, or transaction amounts.
5. **No Silent Persistence**: Never write uploaded files to permanent disk directories, never cache financial API responses (`Cache-Control: no-store`), and never store transactions in browser `localStorage`/`IndexedDB` by default.
6. **Synthetic-Only Public Footprint**: Public repository, screenshots, CI logs, and demo mode use 100% synthetic data.

---

## 2. Trust Boundaries
- **Boundary 1 (Untrusted Input -> Parser)**: User-uploaded CSV files (potentially crafted, malformed, oversized, or containing malicious formulas/HTML).
- **Boundary 2 (Browser -> Localhost API)**: React SPA communicating with Spring Boot on `127.0.0.1`. Threat: other open browser tabs attempting cross-origin / DNS rebinding attacks against localhost.
- **Boundary 3 (In-Memory Session -> Host OS / Logs / Exports)**: Risk of accidental leakage into log files, OS `/tmp`, browser storage, or exported CSV/JSON reports.

---

## 3. STRIDE Threat Model

| Category | Specific Threat Scenario | Severity | Concrete Mitigation (P0 Mandatory) |
| :--- | :--- | :--- | :--- |
| **Spoofing** | Malicious webpage in another browser tab sends requests to `http://127.0.0.1:8080/api/...` via CSRF or DNS rebinding | High | Bind Spring Boot to `127.0.0.1`; enforce strict `Host` header allowlist (`localhost`, `127.0.0.1`); enforce strict CORS; require a per-boot/session custom header or anti-CSRF token. |
| **Tampering** | Crafted CSV narration injects Excel formulas (`=CMD|...`) that execute when the user exports and opens a LeakRadar CSV report | High | Sanitize all exported CSV cells starting with `=`, `+`, `-`, `@`, `\t`, `\r` by prefixing `'`. |
| **Tampering / XSS** | Crafted bank narration contains `<script>` or HTML payload rendered in the evidence viewer | High | Render all untrusted strings as escaped React text nodes; enforce strict CSP (`default-src 'self'; script-src 'self'; object-src 'none'`). |
| **Repudiation / Audit Integrity** | Finding cannot be verified or user disputes why a charge was flagged | Medium | Attach immutable `sourceRowNumber`, `sourceFileId`, `canonicalTransactionId`, and deterministic `ruleId` to every finding; log user resolution transitions in-session. |
| **Information Disclosure** | Raw narrations/amounts leak into Spring Boot exception stack traces, HTTP logs, `/tmp` multipart files, or browser cache | High | Override `toString()` to redact PII; global exception handler returns sanitized error codes; stream uploads in-memory (or immediately shred/delete temp files); send `Cache-Control: no-store`; zero `localStorage` usage. |
| **Information Disclosure** | Real user bank statement accidentally committed to Git repo during development | Critical | Strict `.gitignore` for `*.csv`, `*.pdf`, `*.xlsx` outside `datasets/synthetic/`; pre-commit hook scanning for non-synthetic files. |
| **Denial of Service** | 500 MB CSV upload, 1,000,000-row file, or ReDoS narration string freezes or crashes local JVM | Medium | Enforce 25 MB upload limit, 100,000 row cap, streaming CSV parsing, and linear-time regexes (no nested quantifiers) with unit-tested ReDoS guards. |
| **Elevation of Privilege** | Filename path traversal (`../../...`) attempts to read/write host files | High | Never pass user-supplied filenames to filesystem APIs; generate internal UUID handles only. |

---

## 4. Known Residual Risks (Accepted / Documented for Local Mode)
- **Compromised Host OS / Malware**: If the user's local machine already has a keylogger or memory-scraping malware, a local web app cannot defend against host-level compromise.
- **OS Swap / Hibernation**: Volatile JVM heap memory could theoretically be paged to OS swap; full-disk encryption (FileVault/BitLocker/LUKS) is recommended to users as a host-level best practice.
