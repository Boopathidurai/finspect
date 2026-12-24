# FinSpect | Codex evidence pack

**Project:** Privacy-First Recurring Spend & Billing Anomaly Inspector  
**Reviewed source revision:** `9bce65d2ede633957a0ecc986e68fc221d86a428`  
**Prepared:** 24 December 2026 (IST)  
**Repository:** [Boopathidurai/finspect](https://github.com/Boopathidurai/finspect)  
**Deployment supplied by author:** [finspect.onrender.com](https://finspect.onrender.com/)

This is a navigation index and synthesis of contemporaneous repository records, not a newly created transcript of every Codex session. Sources distinguish performed work from plans, local checks from hosted checks, and synthetic scenarios from real-world outcomes. The public repository and remote SHA have now been verified; hosted deployment verification and the observed CI failure remain release gates; see the [submission audit](../docs/submission/RELEASE_AUDIT.md).

## 1. Lifecycle evidence map

The participant-supplied official submission form names eight stages: **Understand, Plan, Build, Test, Review, Document, Ship, Automate**. The local work had earlier used Plan & Design, Deploy and Monitor; here, documentation maps to Document, and deployment/operational verification maps to Ship. Detailed judging weights still require confirmation.

| Stage | What Codex assisted with | Primary artifacts and observed evidence | Remaining limitation |
| --- | --- | --- | --- |
| **Understand** | Problem framing, user scenarios, invented statement profiles, edge-case inventory, acceptance criteria, privacy and MVP scope | [Stage prompt](../prompts/01-understand.md); [research](../docs/01-understand/research.md); [edge cases](../docs/01-understand/edge-cases.md); [understand-gap session](STAGE_UNDERSTAND_GAPS_2026-12-05.md); [scope reconciliation](STAGE_SCOPE_RECONCILIATION_2026-12-05.md) | No verified user interviews or bank-specific issuer schemas |
| **Plan** | Monorepo boundaries, canonical data contract, API design, privacy model and conflict resolution between broad proposals and synthetic MVP | [Stage prompt](../prompts/02-plan-design.md); [PRD](../docs/PRD.md); [architecture](../docs/ARCHITECTURE.md); [API contract](../docs/02-plan-design/openapi.yaml); [ADR 0002](../docs/adr/0002-synthetic-mvp-scope.md); [actual reconciliation](STAGE_SCOPE_RECONCILIATION_2026-12-05.md) | Independent acceptance review pending |
| **Build** | Java ingestion and deterministic rules, Spring Boot orchestration, React review UI, later account/device workflows | [Implementation record](../docs/03-build/implementation.md); [engine ingestion prompt](../prompts/03a-engine-ingestion.md); [normalization](../prompts/03b-merchant-normalization.md); [rules](../prompts/03c-anomaly-rules.md); [API](../prompts/03d-api.md); [web](../prompts/03e-web.md); [initial local stages record](STAGES_01_09_LOCAL.md); [device report](STAGE_DEVICE_REPORT.md); [device findings](STAGE_DEVICE_FINDINGS.md) | Hosted browser rules are narrower than Java engine; no universal PDF support |
| **Test** | Synthetic parser, anomaly, API authorization, browser and export tests; regression and benchmark | [Stage prompt](../prompts/04-test.md); [test report with exact commands/results](../docs/04-test/report.md); [historical local stages](STAGES_01_09_LOCAL.md); [on-device review regression](STAGE_DEVICE_REVIEW.md); [current submission verification](STAGE_SUBMISSION_PACK_2026-12-24.md) | Independent holdout, cross-browser and live full journey pending |
| **Review** | Identified ambiguous merchant/refund behavior, false-positive risks, logs and release boundaries; iterated UI and evidence workflow | [Stage prompt](../prompts/05-review.md); [review report](../docs/05-review/review.md); [scope reconciliation](STAGE_SCOPE_RECONCILIATION_2026-12-05.md); [device review](STAGE_DEVICE_REVIEW.md) | Independent human disposition and full security audit pending |
| **Document** | README quickstart and limitations, architecture and ADRs, API contract, test report, operational runbook, evidence index and judge-facing guide | [README](../README.md); [architecture](../docs/ARCHITECTURE.md); [test report](../docs/04-test/report.md); [runbook](../docs/07-monitor/runbook.md); [submission guide](../docs/submission/README.md); [task record](STAGE_SUBMISSION_PACK_2026-12-24.md) | Full independent documentation/accessibility review pending |
| **Ship** | Repeatable local build/package, Docker/Render single-service configuration, hosted server restrictions, local health and metrics | [Deploy prompt](../prompts/06-deploy.md); [monitor prompt](../prompts/07-monitor.md); [release instructions](../docs/06-deploy/release.md); [Render Dockerfile](../Dockerfile.render); [actual packaging and loopback hosted check](STAGE_RENDER_DEMO.md); [local restart](STAGE_LOCAL_SERVICE_RESTART_2026-12-05.md); [runbook](../docs/07-monitor/runbook.md) | Author supplied live URL; current live health and deployed revision unverified |
| **Automate** | CI build, tests, scheduled synthetic quality gate, optional opt-in local CSV watcher | [Stage prompt](../prompts/08-automate.md); [automation design](../docs/08-automate/automation.md); [CI workflow](../.github/workflows/verify.yml); [watcher](../scripts/watch-statement-folder.ps1); [actual upgrade record](STAGE_08_UPGRADE.md); [observed failed push run](https://github.com/Boopathidurai/finspect/actions/runs/51229313577) | Remote smoke step failed (401 vs 200); later gates skipped; real watcher operations not verified |

## 2. Chronological implementation trace

The following are observed **local Git commits**. A commit title is not itself proof of a particular prompt or model. The evidence references above contain actual recorded session context. Remote publication of this index requires approval.

| Commit (short SHA) | Recorded date | Change |
| --- | --- | --- |
| `b90cd4f` | 2026-12-04 | Bootstrap FinSpect monorepo |
| `0558721` | 2026-12-04 | Build FinSpect statement audit engine, API and dashboard |
| `6ef1cf8` | 2026-12-22 | Build FinSpect statement analysis and onboarding |
| `5427491` | 2026-12-22 | Add polished workspace profile and history menus |
| `444db86` | 2026-12-22 | Package the synthetic demo for a single Render web service |
| `811a3a0` | 2026-12-23 | Analyze CSV and text PDF statements on device in the hosted app |
| `6d6aa09` | 2026-12-23 | Show evidence-backed billing findings in on-device reports |
| `9bce65d` | 2026-12-23 | Highlight billing discrepancies and save reports on device |

## 3. Codex capabilities and human oversight

| Capability | Evidence of actual use |
| --- | --- |
| Repository-aware tasks and context | [AGENTS.md](../AGENTS.md), [bootstrap record](STAGE_00_BOOTSTRAP.md), [task evidence protocol](EVIDENCE_TEMPLATE.md) |
| Requirement/architecture refinement | [Scope reconciliation](STAGE_SCOPE_RECONCILIATION_2026-12-05.md), including correction of unverified issuer assumptions |
| Editing code and tests | [Initial stages](STAGES_01_09_LOCAL.md), [device report](STAGE_DEVICE_REPORT.md), [device review](STAGE_DEVICE_REVIEW.md) |
| Shell and verification | [Test report](../docs/04-test/report.md), [Render packaging](STAGE_RENDER_DEMO.md), [current submission verification](STAGE_SUBMISSION_PACK_2026-12-24.md) |
| Iterative UI development | [Interface redesign](UI_REDESIGN.md), [device findings](STAGE_DEVICE_FINDINGS.md) |
| Security/privacy and automation | [Review](../docs/05-review/review.md), [threat model](../docs/01-understand/07-privacy-and-threat-model.md), [automation upgrade](STAGE_08_UPGRADE.md) |

The user's documented choices include a single monorepo, synthetic public demo, restricted private server-side imports, Render hosting, a browser-side report and clearer discrepancy review. Independent acceptance and release review are still human gates. No runtime LLM is required for the deterministic anomaly rules.

### Model and reasoning-effort discipline

See the reconstructed [model usage log](MODEL_USAGE_LOG.csv) for selected entries transcribed from existing evidence. It includes exact names only where recorded, family/unknown qualifiers where applicable, and unavailable effort settings. The original records remain authoritative. It is not a complete export of Codex usage, and it does not assert model/effort optimization that was not recorded. Missing settings should only be supplemented from genuine approved session records, never guessed.

## 4. Corrections and failed attempts

| Issue observed | Correction or disposition | Original record |
| --- | --- | --- |
| Maven used Java 19 despite the Java 21 requirement | Selected installed JDK 21; rebuilt/tested reactor | [Bootstrap](STAGE_00_BOOTSTRAP.md), [initial stages](STAGES_01_09_LOCAL.md) |
| Maven cache/dependency access and Windows file-lock problems | Offline/cache-aware runs and isolated build copies; preserved failures | [Initial stages](STAGES_01_09_LOCAL.md), [automation upgrade](STAGE_08_UPGRADE.md) |
| Proposed bank profiles were not supported by verified issuer schemas | Reconciled scope with ADR 0002; synthetic profiles remain clearly labeled | [Scope reconciliation](STAGE_SCOPE_RECONCILIATION_2026-12-05.md) |
| Initial browser audit timed out on teardown | Separate Vite preview and headless Edge rerun passed | [Initial stages](STAGES_01_09_LOCAL.md) |
| PowerShell invocation dropped hosted Vite mode; existing JAR blocked packaging | Named `build:hosted` script and fresh staging directory; package and local health checks passed | [Render demo](STAGE_RENDER_DEMO.md) |
| Hosted private-import design needed a safer user-facing path | On-device limited analysis; focused Chrome test checked no statement upload and current save/open/delete flow | [Device report](STAGE_DEVICE_REPORT.md), [device review](STAGE_DEVICE_REVIEW.md) |

## 5. Quality evidence and honest labels

- Historical engine benchmark: 5,000 generated rows, 5 warm-ups, 20 timed runs, p95 **783.19 ms**, zero failures; Windows/Corretto 21.0.11, disclosed CPU family in [test report](../docs/04-test/report.md). This excludes HTTP/browser work and is not an SLA.
- Fresh local benchmark, 2026-12-24: 5,000 rows, 5 warm-ups, 20 timed runs, p95 **208.25 ms**, zero failures; Windows 11, Microsoft Java 21.0.13.1, Intel Core i3-1005G1 @ 1.20 GHz, 4 OS-reported logical processors. Separate local result, not a production speed claim.
- Historical designed-scenario evaluation: 5,000 generated rows across 10 statements. Four rules recorded 100% statement-level precision/recall on those designed labels. The 90%/85% thresholds are a regression gate; no independent holdout or production accuracy claim.
- Latest recorded hosted browser local verification before this task: focused Chrome Playwright case passed in 6.5 seconds (mocked account endpoints), including evidence filtering, save/open/delete and request restrictions. It is not live Render proof.
- Current local Java and frontend verification: see [release audit](../docs/submission/RELEASE_AUDIT.md) and the [current task record](STAGE_SUBMISSION_PACK_2026-12-24.md).

## 6. Submission evidence integrity

- Public materials use synthetic fixtures; no actual statement files or private credentials are included intentionally. A limited repository scan is not a guarantee of no secrets.
- Actual task records are retained, including failures and unresolved limitations. No screenshots, test results, interview findings, commit histories, session exports or live deployment proof have been fabricated.
- A [historical sample screenshot](assets/sample-audit.png) exists. It depicts an earlier synthetic audit, not the current deployed UI.
- The [final submission guide](../docs/submission/README.md) contains the proposed form text, walkthrough and release gates.

**Open evidence gates:** actual workshop date/window; deployed build identity and live check; resolve observed failed CI run; human review; optional license selection; independent synthetic holdout; consented redacted model/session evidence, if the organizer requires it. Public GitHub visibility and the reviewed remote SHA have been verified.
