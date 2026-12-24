# FinSpect | Judge walkthrough and video script

**Recommended length:** 3–4 minutes. Use a fresh browser profile, disposable demo credentials if sign-in is required, and synthetic data exclusively. Do not show passwords, account emails, browser storage, personal statements, or unrelated chat history in the recording. No video has been recorded or uploaded by this preparation task.

## Preparation

- Open [the live FinSpect URL](https://finspect.onrender.com/) and allow it to start. Confirm the application and health endpoint yourself before recording.
- Keep the [bundled example](../../frontend/web/public/example-billing-review.csv) available. It is an intentionally invented, six-row USD statement; choose USD if the UI requests a default currency.
- The current application requests sign-in. For an actual judge-facing walkthrough, arrange a disposable synthetic demo account or an approved guest flow; do not publish a reusable personal credential. A no-signup demonstration is still a project quality gate.
- Open the [public repository URL](https://github.com/Boopathidurai/finspect), evidence index, test report and CI workflow in advance. Show only links that are actually accessible.

## Sequence

| Time | What to show | Narration |
| --- | --- | --- |
| 0:00–0:25 | Landing page | “FinSpect is a privacy-first recurring-spend and billing-anomaly inspector. Long statements can hide recurring price changes and repeated charges. We help people inspect the evidence rather than make unsupported fraud claims.” |
| 0:25–0:50 | Synthetic demo / hosted file analysis | “The application offers a bundled synthetic audit. The hosted file analysis also performs a limited statement report on the device. For this competition I will use invented data only.” |
| 0:50–1:25 | Select **Analyze my file**, then download/upload the example CSV | “This example includes four monthly Sample Music debits and two distinct Sample Cinema debits on one day. FinSpect surfaces the price difference and possible duplicate, along with monthly patterns.” |
| 1:25–1:55 | Inspect the discrepancy and source-row filter | “The Sample Music amount changed from USD 10 to USD 15: a USD 5 increase, or 50% against the prior three-charge median. The two USD 8 Sample Cinema debits are a possible duplicate, not a confirmed unauthorized charge.” |
| 1:55–2:15 | **Download full report (JSON)**; optionally save/open/delete a synthetic report on device | “The report contains transaction evidence and rule explanations. Saving on this device is optional; the user can delete a saved report.” |
| 2:15–2:40 | Architecture / sample audit review | “The Spring Boot API orchestrates the Java engine for synthetic audit workflows. The separate hosted browser report has a narrower rule set. Monitor health and keep personal import explicitly bounded.” |
| 2:40–3:20 | Repository, evidence pack, tests, commit history, workflow | “Codex supported the eight stages from Understand to Automate. I preserve prompts, decisions, actual failures and fixes, test records and version history. Historical metrics come from synthetic scenarios, not real-world validation.” |
| 3:20–3:40 | End on product view | “FinSpect makes unusual billing patterns easier to investigate with evidence, privacy boundaries and human control. It does not connect to bank accounts or cancel subscriptions.” |

## Verification checklist before recording

- [ ] Judge can access the actual deployed UI in a signed-out/private browser.
- [ ] Synthetic six-row example loads, shows a monthly pattern and two potential findings (price increase and repeated debit).
- [ ] Evidence inspection selects the relevant source rows; JSON download completes.
- [ ] An optional synthetic saved report can be reopened and deleted.
- [ ] Health endpoint returns a healthy response; hosted private server import remains disabled.
- [ ] Browser-side file selection does not transmit file contents to the analysis API.
- [ ] The repository and evidence links are public, and CI status is presented accurately.

If live behavior differs from the recorded local build, do not edit the demo to disguise the discrepancy. Record the observed difference, determine the deployed commit, and reverify after an authorized fix.
