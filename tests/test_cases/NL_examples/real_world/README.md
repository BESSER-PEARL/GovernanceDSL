# GovernanceDSL policy cookbook

Each recipe includes a real governance rule, a runnable GovernanceDSL policy,
and an example outcome.

- [Require two maintainer approvals before merging a pull request](besser_merge_approval.md) — BESSER’s approval threshold during the first 14 days of review.
- [Require code review and owner approval before merging](kubernetes_pr_review_approval.md) — Kubernetes’s review and approval stages, followed by a check for merge labels.
- [Let contributors appeal a consensus decision](ebm2onnx_appeal.md) — ebm2onnx’s maintainer review and escalation to its Technical Steering Committee.

## Contributing source notes

Use the [source notes template](template.md) to record an upstream rule. Files
whose names start with an underscore contain examples with an incomplete or
unresolved DSL translation.
