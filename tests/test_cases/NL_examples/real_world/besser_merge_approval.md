# Require two maintainer approvals before merging a pull request

## Source rule

BESSER requires two maintainer approvals to merge a pull request. After the PR
has been open for more than 14 days, one approval is enough. An objection from
a maintainer blocks the merge. [BESSER pull request governance, rule 3.4](https://github.com/BESSER-PEARL/BESSER/blob/master/GOVERNANCE.md#3-pull-request-governance)

## GovernanceDSL policy

Open the policy file [`besser_merge_approval.gov`](../../valid_examples/real_world/besser_merge_approval.gov).
The policy models the two-approval threshold during the initial review window.
The later one-approval exception and the maintainer veto are outside this model.

- The scope is a pull request merge in `BESSER-PEARL/BESSER`. The `maintainers` role can vote.
- `MinParticipants: 2` requires two distinct voters. `ratio: 1.0` requires approval from every vote counted in the decision.
- `Deadline reviewDeadline: 14 days` sets the deadline 14 days after voting opens. In this example, voting opens when the pull request opens.

## Worked decision

Assume Alice and Bob are the only eligible maintainers for this sample vote.

| Event | Decision |
| --- | --- |
| Alice approves on day 2. | Pending with one approval. |
| Bob approves on day 3. | The engine accepts the merge proposal. |

This scenario was verified with GovernanceDSL 0.1.2 and Governance Decision
Engine 1.0.0. [Governance Decision Engine](https://github.com/BESSER-PEARL/GovernanceDecisionEngine)

## Try it

Save a local copy of the policy file and use it with the [Python quickstart](../../../../README.md#parse-this-policy-in-python).
The parser prints `mergeApproval (MajorityPolicy)`.
