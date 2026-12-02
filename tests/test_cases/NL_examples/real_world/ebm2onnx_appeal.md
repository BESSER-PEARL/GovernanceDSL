# Let contributors appeal a consensus decision

## Source rule

ebm2onnx makes project decisions through maintainer consensus. A contributor
can appeal a decision by opening an issue. The maintainers review the appeal
and reply in writing. If they deny it, the contributor can bring it to the
Technical Steering Committee (TSC), which also replies in writing.
[ebm2onnx governance, sections 2.1 and 2.2](https://github.com/interpretml/ebm2onnx/blob/master/GOVERNANCE.md)

## GovernanceDSL policy

Open the policy file [`ebm2onnx_governance.gov`](../../valid_examples/real_world/ebm2onnx_governance.gov).
`decisionMaking` uses `LazyConsensusPolicy` for the original decision. Its
`AppealRight` points to `appealingPolicy`, the maintainers’ review. That
policy’s `AppealRight` points to `appealingPolicyTSC`, the committee’s review.
The model lists contributors, maintainers, and TSC members as eligible
appellants at both stages. Both reviews use `ConsensusPolicy`.

## Worked decision

Suppose a contributor opens an appeal issue. For this simulation, the caller
selects each review policy and evaluates it after the ballots have been cast.

| Review | Ballots | Decision |
| --- | --- | --- |
| Maintainers | One approves the appeal and one opposes it. | The appeal is denied. |
| TSC after the contributor escalates | Both committee members approve the appeal. | The appeal is accepted. |

GovernanceDSL 0.1.2 resolves the appeal links, and Decision Engine 1.0.0
reproduces both ballot outcomes. Issue creation, selection of the next review,
and written replies are handled outside this simulation.
[Governance Decision Engine](https://github.com/BESSER-PEARL/GovernanceDecisionEngine)

## Try it

Save a local copy of the policy file and follow the [Python quickstart](../../../../README.md#parse-this-policy-in-python).
Set the filename in `parse_policy.py` to `ebm2onnx_governance.gov`. The parser
prints these three policies.

```text
decisionMaking (LazyConsensusPolicy)
appealingPolicy (ConsensusPolicy)
appealingPolicyTSC (ConsensusPolicy)
```
