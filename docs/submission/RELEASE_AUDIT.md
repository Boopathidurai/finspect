# FinSpect | Submission release audit

**Review date:** 24 December 2026, IST.  
**Base source revision:** `9bce65d2ede633957a0ecc986e68fc221d86a428` (`main`).  
**Overall:** Local documentation is prepared; external acceptance and publication gates remain open. This is not a penetration test, production certification or organizer compliance statement.

## 1. Verification results

| Check | Result | Evidence / qualification |
| --- | --- | --- |
| Local and remote Git history | Verified | Eight local commits observed; GitHub `main` was confirmed on 2026-12-24 at `9bce65d2ede633957a0ecc986e68fc221d86a428`, matching reviewed local source. |
| Repository visibility | Public, verified | Initial 404 was superseded by successful repository metadata and public web retrieval on 2026-12-24. |
| Live deployment | Unable to verify | Author supplied `https://finspect.onrender.com/`. Web retrieval could not access the homepage, health or capabilities. Direct HTTP requests failed DNS resolution; in-app browser attachment timed out. These are environment limitations, not proof the application is down. |
| Java unit/controller tests | Passed locally | `mvn -o -B -ntp test` on Microsoft OpenJDK 21.0.13.1 / Maven 3.9.6; 11 engine + 9 API tests, zero failures/errors/skips; exit 0. Existing build outputs were up to date; no clean package performed. |
| Frontend focused tests | Passed locally | `node --test tests/e2e/findings-export.test.mjs tests/e2e/recovery-ledger.test.mjs tests/e2e/rule-profile.test.mjs`: 6 passed, 0 failed; Node 23.10.0, experimental type-stripping warning. |
| Hosted frontend compilation | Passed locally | `npm run build:hosted` in `frontend/web`: TypeScript and Vite build passed, 28 modules transformed; uses existing installed dependencies, not a fresh installation. |
| Focused on-device browser check | Assertions passed; command interrupted | `npx --no-install playwright test e2e/device-report.spec.ts` ran against local hosted preview on port 4185, installed Chrome, mocked auth and synthetic CSV/PDF. Runner printed one test `ok` (3.4s); teardown did not complete and session was interrupted (exit 1). Not a fully passing command or live Render test. |
| Benchmark on current engine classes | Passed locally | `java -cp "backend/engine/target/classes;backend/engine/target/test-classes" dev.finspect.engine.EngineCheck benchmark`: 5,000 rows, 5 warmups, 20 measured, p95 208.25 ms, 0 failures; Windows 11, Microsoft Java 21.0.13.1, Intel Core i3-1005G1 @ 1.20 GHz (4 logical processors reported by OS). Engine only. |
| Sensitive-file screening | Limited check passed | Inspected names of 175 tracked files, selected history names and a narrow set of obvious private-key/token patterns (file names only). No matching private-key/token indicators or tracked database/environment/private-key/PDF/spreadsheet history names identified by the screening patterns. CSV paths were labeled sample/synthetic/evidence. This is not exhaustive content or history secret scanning. |
| License | Pending | No tracked project-root `LICENSE` observed. Fonts have individual license files. Choose a project license only with the author's approval and confirm whether required by the competition. |
| CI and dependency security | Remote CI failed | [Push workflow run 51229313577](https://github.com/Boopathidurai/finspect/actions/runs/51229313577) failed on `smoke.mjs:12` (actual HTTP 401 vs expected 200). Java package, npm ci/build and focused export tests passed. The smoke script calls the protected sample audit without authentication; the later regression gate and npm audit were skipped. Full dependency and deep secret/history scans remain pending. |
| Submission form and deadline | Form received; workshop date pending | Participant supplied final form text: one evidence-pack file, maximum 10 MB; eight stages Understand, Plan, Build, Test, Review, Document, Ship, Automate. Workshop date and one-month eligibility still need confirmation. |

### Benchmark interpretation

The current local benchmark result is not the earlier 783.19 ms result; both are separate observed executions on disclosed environments. Benchmark excludes HTTP throughput, Render latency and browser rendering. The source's prior 100% precision/recall result refers to ten **designed** synthetic statements, evaluated at statement-level, and is not an independent holdout or real-world accuracy claim. See [original report](../04-test/report.md).

## 2. Highest-priority judge-access gates

1. **Public repository:** [GitHub](https://github.com/Boopathidurai/finspect) is verified public; complete the privacy and history scan before publishing new evidence. No visibility changes were made.
2. **Hosted application:** Open [FinSpect](https://finspect.onrender.com/) in a signed-out browser. Verify [health](https://finspect.onrender.com/actuator/health) and [capability endpoint](https://finspect.onrender.com/api/v1/capabilities), as applicable. Confirm it serves the expected revision and the full synthetic workflow is accessible. No hosted account or file was created during this review.
3. **No-signup demo conflict:** Project instructions target a demo that works without signup, but current README and application require sign-in. Provide reviewed synthetic judge access or approve a guest-mode implementation separately. Do not publish personal credentials or assume this meets the no-signup goal.
4. **Hosted privacy boundaries:** Source configuration in `Dockerfile.render` disables server-side private import and local recovery; earlier local packaged checks observed these settings. Confirm on actual hosted release. Hosted on-device processing is narrower than the Java engine and any saved browser report stays on that browser/device. Use synthetic data only in the competition demo.
5. **CI:** The [observed failed run](https://github.com/Boopathidurai/finspect/actions/runs/51229313577) requires authentication-aware smoke verification. Update tests to use synthetic accounts correctly without weakening production authorization; rerun full verification with approval. Do not manufacture a green badge.

## 3. Final release checklist

- [x] Local source tree, commit history, architecture and evidence artifacts inspected.
- [x] Form copy, judge walkthrough, evidence pack and model-use summary prepared.
- [x] Current local Java tests, focused Node tests, hosted build and engine benchmark passed.
- [ ] Confirm project license and actual workshop date/window (form requirements received).
- [x] Verify public repository visibility and current remote branch SHA.
- [ ] Perform a full repo/history privacy and credentials scan before publication.
- [ ] Verify live hosted health, capabilities, deployed source revision and judge demo access.
- [ ] Complete the walkthrough against the actual hosted application with synthetic data.
- [ ] Resolve observed CI HTTP 401 smoke failure, verify full CI and dependency review.
- [ ] Record demo video if required; upload only reviewed synthetic material.
- [ ] Review changes, approve commit/push and submit through official link before confirmed deadline.

No application code has been modified for this submission task. No Git commit, push, repository visibility change, live account creation, cloud change or contest submission has been made.
