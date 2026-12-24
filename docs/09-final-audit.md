# FinSpect submission checklist

For the latest judge-facing package prepared on 2026-12-24, see [submission guide](submission/README.md), [release audit](submission/RELEASE_AUDIT.md) and [Codex evidence pack](../evidence/CODEX_EVIDENCE_PACK.md). Deployment URL supplied by the author: https://finspect.onrender.com/. External verification remains open.

| Stage | Deliverable | Remaining evidence |
| --- | --- | --- |
| Understand | Research, interview plan, synthetic profiles and edge-case inventory | Real interviews and verified issuer schemas |
| Plan and design | Local decisions, contracts and threat model | Independent acceptance review |
| Build | Engine, API and dashboard | See implementation limits |
| Test | Synthetic rule assertions, controller and HTTP journey checks | Independently labeled holdout and full edge-case coverage |
| Review | Financial, privacy and release findings | Human disposition and production readiness review |
| Deploy | Docker files and loopback quickstart | Verified externally accessible deployment |
| Monitor | Aggregate counters, health and operator runbook | Observed service degradation and alert data |
| Automate | Nightly synthetic regression threshold gate and opt-in local watch-folder audit | Remote runs, fixture-failure evidence and CI links |

## Judge walkthrough

“FinSpect helps you investigate recurring charges using the evidence already in a statement.” Load the sample, inspect the Streamhouse price finding and its monthly source rows, then mark it reviewed. Open the duplicate finding and point out the posting-time caveat. Show the evidence folder and actual checks in the test report.

## Before submission

- Review the official rules and replace provisional stage labels if needed.
- Verify repository visibility, license, commit history and consent for any external evidence.
- Repeat the quickstart from a clean checkout and review release gates.
- Verify any CI, deployment and evidence links before submitting.

See [competition verification](COMPETITION_VERIFICATION.md), [build limits](03-build/implementation.md), and [session evidence](../evidence/).
