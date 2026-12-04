# Local verification

The checked-in tests exercise five synthetic layouts, exact signed amounts, Indian grouping, month-end schedules, rule evidence, refunds, reversal suppression, repeat and overlapping imports, account/currency isolation, and hosted upload denial. See the [edge-case inventory](../01-understand/edge-cases.md) for the broader test scope.

On an isolated workspace copy, `mvn -B -ntp -o package` succeeded with Corretto 21.0.11 (six tests, zero failures, zero errors). The frontend also built from an isolated copy via `npm ci` and `npm run build`. The packaged API passed `node tests/e2e/smoke.mjs`, including case review, exact-decimal refund terms, threshold updates, audit isolation and upload denial. Compose configuration validated, but the Docker Desktop engine was unavailable for a container startup test.

The Playwright scenario reached the Reviewed state and captured the [synthetic dashboard](../../evidence/assets/sample-audit.png). The first successful scenario run exceeded its 90-second global timeout during teardown. A rerun with a separately managed Vite preview and headless Edge exited successfully with one passed test (1.2 minutes).

## 5,000-row engine benchmark

Direct `javac` / `java` run of `dev.finspect.engine.EngineCheck benchmark` with Corretto 21.0.11 on the Windows development host (Intel64 Family 6 Model 126 Stepping 5). A deterministic in-memory fixture generated 5,000 unique merchant debit rows. The timed region includes UTF-8 parsing, normalization and rule evaluation. It excludes HTTP and browser work.

After `mvn test`, reproduce the benchmark from the repository root on Windows:

```powershell
java -cp "backend/engine/target/classes;backend/engine/target/test-classes" dev.finspect.engine.EngineCheck benchmark
```

| Rows | Warmups | Measured runs | p95 | Failures |
| --- | --- | --- | --- | --- |
| 5,000 | 5 | 20 | 783.19 ms | 0 |

## Synthetic scenario evaluation

`node tests/e2e/evaluate.mjs` processed 5,000 generated rows in ten statements through the local HTTP import API. Each label records whether a rule should fire anywhere in a statement.

| Rule | True positives | False positives | False negatives | True negatives |
| --- | --- | --- | --- | --- |
| Price drift | 5 | 0 | 0 | 5 |
| Possible duplicate | 3 | 0 | 0 | 7 |
| Post-cancellation debit | 6 | 0 | 0 | 4 |
| Expected refund shortfall | 4 | 0 | 0 | 6 |

Precision and recall were 100% for each rule on these ten designed scenarios. Independent holdout testing, row-level accuracy, full edge-case coverage and accessibility audits remain pending.
