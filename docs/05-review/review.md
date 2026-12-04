# Stage 5 review

| Priority | Finding | Disposition |
| --- | --- | --- |
| High for shared deployment | Demo state can be exhausted by repeated creations. | Bounded state, request body and worker limits constrain resource use. Verify additional ingress rate limiting before publication. |
| Medium | Merchant-only credit matching cannot establish refund causality. | Rule states amount as potential and warns credits may be unrelated. |
| Medium | Unknown aggregator descriptors could combine distinct subscriptions. | Exclude such rows and show a warning. Underlying merchant resolution is pending. |
| Medium | Date-only reversal matching can suppress genuine duplicate findings. | Suppression is conservative. Evaluate with independently labeled samples. |
| Medium | CSV parser cannot infer issuer conventions or multiline dialects. | Synthetic headers documented. Unsupported content rejected. |
| Medium | Raw Java exception reasons may include input values. | Explicit API error codes and suppressed default error messages. |
| Low | Spreadsheet formula execution if a future export includes untrusted text. | Export absent. Require escaping when export is introduced. |

Review dispositions are from this implementation session. Independent human disposition is pending.
