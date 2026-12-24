# FinSpect | Submission form copy

Use the following content when the official contest form is available. Field names are proposed; match the actual form and its word limits. Values requiring the author's confirmation are deliberately not invented.

| Field | Suggested answer |
| --- | --- |
| Project title | FinSpect |
| Tagline | Privacy-First Recurring Spend & Billing Anomaly Inspector |
| Category | FinTech / BFSI (if offered) |
| Project type | Full-stack web application |
| GitHub URL | https://github.com/Boopathidurai/finspect |
| Live URL | https://finspect.onrender.com/ |
| Evidence pack | `evidence/CODEX_EVIDENCE_PACK.md` in the repository (publish after approval) |
| Technology | React, TypeScript, Vite; Java 21, Spring Boot; H2; PDFBox, PDF.js, Papa Parse; Maven; Docker; GitHub Actions |
| AI development tool | OpenAI Codex |
| Demo video URL | Pending recording and upload by the author |
| Author / participant ID | Enter the actual registered details from the official invite |

## Short description

FinSpect helps people investigate recurring spending and potential billing discrepancies in transaction statements. It identifies patterns and price changes, surfaces possible repeated debits with rule explanations and source evidence, and supports review and reporting. Its synthetic demo and browser-side statement analysis demonstrate a privacy-conscious approach without bank integration or external LLM transmission of statement data.

## Problem statement

People who pay for subscriptions and other recurring digital services may not notice changes to charges or repeated debits in lengthy bank and card statements. Traditional manual review requires comparing dates, merchant descriptions, amounts and prior statements. The same merchant or amount alone cannot prove a duplicate charge, fraud or refund entitlement. FinSpect aims to reduce this investigation effort while keeping financial claims explainable and cautious.

## Solution and differentiation

FinSpect combines a deterministic financial analysis engine, an API for audit orchestration, and a React evidence-focused review interface. It uses explicit currencies, debit/credit direction, source transaction references and exact monetary arithmetic. Server-side synthetic audits support recurring patterns and investigation rules; the hosted on-device report separately supports basic CSV/text-PDF totals, monthly recurrence, price increases and possible repeated charges, without sending the selected file to the analysis API. User review, cancellation/refund terms and recovery evidence are distinguished from potential findings. This is an investigation assistant, not an autonomous financial actor.

## How Codex was used

Codex assisted with repository setup, requirement refinement and scope reconciliation, architecture decisions, incremental implementation, synthetic test design, failure diagnosis, UI iteration, local packaging, deployment configuration, observability and automation. The implementation includes real records of failed and successful attempts, such as JDK compatibility issues, Windows file locks, hosted-build mode corrections and browser workflow verification. The repository includes staged prompts, actual evidence records, source changes, commit history and reproducible commands. Exact model identifiers are included only where recorded; unavailable reasoning-effort settings are marked unavailable. The application itself uses deterministic rules; Codex is the software development tool, not a runtime LLM.

## Observed results and limitations

The 24 December 2026 local engine benchmark processed 5,000 synthetic rows with 20 measured runs after 5 warm-ups, p95 208.25 ms and zero failures (Windows 11, Java 21.0.13.1, Intel Core i3-1005G1 @ 1.20 GHz, four OS-reported logical processors), excluding HTTP/browser work. The historical benchmark recorded p95 783.19 ms; neither observation is a hosted-service SLA. A prior evaluation of ten designed synthetic statements recorded 100% precision and recall for four rules at the statement-level; this is **not** an independent holdout or real-world accuracy estimate. Refer to the [release audit](RELEASE_AUDIT.md) for current checks and to the [test report](../04-test/report.md) for the original evidence. Verified issuer compatibility, broad PDF/OCR support, public release hardening and independently labeled holdout accuracy remain unverified. FinSpect does not claim cancellation, fraud, or guaranteed refunds from statement data alone.

## Before pasting

- Confirm the official deadline, form instructions, whether evidence must be uploaded or linked, and eligibility.
- Verify the public GitHub and live application URLs from a signed-out browser.
- Publish the evidence index and use a stable repository commit URL after approval; do not paste an uncommitted link as if it were already available online.
- Record and upload the synthetic-only demo video if required; add its actual URL.
