# Operator runbook

Probe /health for application availability and /actuator/health for process health. Public actuator exposure is health only. On a loopback diagnostics run, set MANAGEMENT_ENDPOINTS_WEB_EXPOSURE_INCLUDE=health,metrics and inspect /actuator/metrics. Never proxy or publish the metrics route.

- finspect.import.attempts tracks analysis attempts (includes sample).
- finspect.import.rows uses the fixed outcomes accepted and rejected.
- finspect.import.failures tracks invalid statement-level input.
- finspect.findings uses a fixed rule ID tag for initial findings.
- finspect.import.duration measures parsing and rule execution.

For rising rejection counts, verify a known synthetic CSV and then retry a malformed synthetic file in local mode. Compare attempt/failure counters. For health failure, use loopback logs, check binding and memory, then restart and repeat the sample smoke. Restart and expiry clear memory state. Keep incident details aggregate and remove audit IDs, authorization headers, descriptions and file names from shared tickets.

Observed locally on 2026-12-04: a malformed synthetic header returned HTTP 400 and the loopback Actuator endpoint reported one import failure. Service degradation and remote alert delivery remain unverified.
