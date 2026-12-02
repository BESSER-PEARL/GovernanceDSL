# Require code review and owner approval before merging

## Source rule

Kubernetes uses `lgtm` to record a qualifying code review and `approved` to
record approval from the relevant owners. Prow checks for both labels, checks
for blocking labels, and accounts for required presubmit jobs before merging.
[Kubernetes code review process](https://www.kubernetes.dev/docs/guide/owners/#the-code-review-process)

## GovernanceDSL policy

Open the policy file [`kubernetes_pr_review_approval.gov`](../../valid_examples/real_world/kubernetes_pr_review_approval.gov).
The recipe assumes one eligible reviewer and one eligible owner approver have
already been assigned for the pull request. It models their decisions and the
merge label checks. `OWNERS` lookup and presubmit jobs are outside the model.

`ComposedPolicy` runs three stages in sequence and requires all three to pass.

| Stage | Rule |
| --- | --- |
| Code review | An eligible reviewer other than the PR author approves. The engine adds `lgtm`. |
| Owner approval | The designated approver casts a separate approval. The engine adds `approved`. |
| Merge | The bot can vote once both labels are present and neither `do-not-merge/hold` nor `needs-rebase` is present. |

## Example outcome

Suppose Ravi is the assigned reviewer and Mei is the assigned owner approver.
The pull request starts with no labels.

| Event | Decision |
| --- | --- |
| Ravi approves the code review. | The engine adds `lgtm` and opens owner approval. |
| Mei approves as an owner. | The engine adds `approved`. With neither blocking label present, the merge stage opens. |
| `k8s-ci-robot` approves. | All three stages have passed. The engine accepts the merge proposal. |

If `do-not-merge/hold` is present when owner approval completes, the merge stage
stays closed even with both required labels. Both outcomes were verified with
GovernanceDSL 0.1.2 and Decision Engine 1.0.0 using a simulated pull request.
[Governance Decision Engine](https://github.com/BESSER-PEARL/GovernanceDecisionEngine)

## Try it

Save a local copy of the policy file and follow the [Python quickstart](../../../../README.md#parse-this-policy-in-python).
Set the filename in `parse_policy.py` to `kubernetes_pr_review_approval.gov`.
The parser prints `kubernetesMerge (ComposedPolicy)`.
