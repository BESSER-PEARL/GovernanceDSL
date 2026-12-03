# A DSL to define and enforce governance policies

GovernanceDSL is a domain-specific language and Python parser for defining who
can take part in governance decisions and what it takes for a proposal to pass.

## Require maintainer approval before merging a pull request

BESSER requires two maintainer approvals to merge a pull request. Once the PR
has been open for more than 14 days, one approval is enough. A maintainer’s
objection blocks the merge. This example models the two-approval threshold
during the initial review window. [BESSER pull request governance](https://github.com/BESSER-PEARL/BESSER/blob/master/GOVERNANCE.md#3-pull-request-governance)

```text
Scopes:
    Projects:
        besserProject from GitHub: BESSER-PEARL/BESSER {
            Activities: codeReview {
                Tasks: mergePullRequest: Pull request { Action: merge }
            }
        }
Participants:
    Roles: maintainers
MajorityPolicy mergeApproval {
    Scope: mergePullRequest
    DecisionType as BooleanDecision
    Participant list: maintainers
    Conditions:
        Deadline reviewDeadline: 14 days
        MinParticipants: 2
    Parameters:
        ratio: 1.0
}
```

**Example outcome.** Suppose Alice and Bob are the two eligible maintainers for a sample vote.
Alice approves on day 2 and the decision stays pending. Bob approves on day 3
and the engine accepts the merge proposal. In this example, voting opens when the
pull request opens. The engine measures the deadline from the start of voting.
[Governance Decision Engine](https://github.com/BESSER-PEARL/GovernanceDecisionEngine)

[**Try the editor**](https://besser-pearl.github.io/GovernanceDSL/)

### Parse this policy in Python

In a virtual environment, install the published parser.

```bash
python -m pip install governancedsl==0.1.3
```

Download [`besser_merge_approval.gov`](tests/test_cases/valid_examples/real_world/besser_merge_approval.gov)
and save the script below as `parse_policy.py` in the same directory.

```python
from pathlib import Path

from antlr4 import CommonTokenStream, InputStream, ParseTreeWalker
from antlr4.error.ErrorListener import ErrorListener
from governancedsl.grammar import PolicyCreationListener, govdslLexer, govdslParser


class RaiseOnSyntaxError(ErrorListener):
    def syntaxError(self, recognizer, offendingSymbol, line, column, msg, e):
        raise ValueError(f"{line}:{column}: {msg}")


source = Path("besser_merge_approval.gov").read_text(encoding="utf-8")
lexer = govdslLexer(InputStream(source))
parser = govdslParser(CommonTokenStream(lexer))
for recognizer in (lexer, parser):
    recognizer.removeErrorListeners()
    recognizer.addErrorListener(RaiseOnSyntaxError())

listener = PolicyCreationListener()
ParseTreeWalker().walk(listener, parser.governance())
for policy in listener.get_policies():
    print(f"{policy.name} ({type(policy).__name__})")
```

Run `python parse_policy.py` from that directory. The parser prints the policy
name and type.

```text
mergeApproval (MajorityPolicy)
```

## Policy cookbook

We provide a [policy cookbook](tests/test_cases/NL_examples/real_world/README.md)
to showcase how open-source software (OSS) governance policies can be expressed
in our DSL. Each recipe includes the source rule, a runnable policy file,
and an example outcome.

## Language reference

A policy file declares `Scopes`, `Participants`, and one or more policies.
Each top-level policy names the scope it applies to. Individual rules specify
who participates, how the decision is made, and what form it takes.

| What to express | How to write it |
| --- | --- |
| Where the policy applies | Define projects, activities, or tasks under `Scopes`, then select one with `Scope: mergePullRequest`. Projects can refer to GitHub or GitLab repositories. |
| Who participates | Declare `Roles` and `Individuals`, and use `(Agent)` to identify an agent. `Participant list: maintainers` selects a role for the policy. `vote value: 1.5` sets a vote weight. |
| What the decision returns | Use `DecisionType as BooleanDecision` for a yes/no decision, `StringList` for named choices, or `ElementList` for choices among declared individuals. |
| How a proposal passes | Choose a voting, majority, absolute majority, consensus, lazy consensus, or leader-driven policy. Under `Parameters`, `ratio: 0.6` sets the threshold ratio for a voting rule. |
| What conditions apply | Use conditions such as `Deadline reviewDeadline: 14 days`, `MinParticipants: 2`, `VetoRight`, or `LabelCondition pre: lgtm, approved`. |
| How to appeal | `AppealRight: { Appealers: Contributors Policy: appealingPolicy }` declares who can appeal and which policy reviews the appeal. |
| How to combine stages | Use `ComposedPolicy` to group phases. Set `Execution: sequential` or `Execution: parallel`, and use `RequireAll: true` to require every phase to pass. |

For the full syntax and data model, see the [ANTLR grammar](governancedsl/grammar/govdsl.g4)
and the [Python metamodel](governancedsl/metamodel/governance.py).

## Contents

The repository structure is divided in five folders:
* `governancedsl/grammar/`: This folder contains the definition of the grammar, or concrete syntax, of our DSL. We used [ANTLR](https://www.antlr.org/) to define our concrete syntax, see [`govdsl.g4`](governancedsl/grammar/govdsl.g4) for the implementation.
* `governancedsl/metamodel/`: This folder contains the metamodel of the abstract syntax of our DSL:
    - [`governance.py`](governancedsl/metamodel/governance.py): The implementation of the abstract syntax metamodel as Python classes.
    - [ocl_constraints.ocl](governancedsl/metamodel/ocl_constraints.ocl): Set of OCL constraints applied to the metamodel (OCL constraints are also included in the BESSER diagrams).
    - Since the metamodel has been created using the [BESSER Web Modeling Editor](https://editor.besser-pearl.org/) we provide several files under `governancedsl/metamodel/besser_models/` folder:
        - `.json` files: The JSON representation that can be used to open the metamodel in the editor.
        - `.svg` and `.png` files: The SVG and PNG representation for visual purposes.
        - `.drawio.png` files: We also provide the metamodel embedded in a PNG file that can be opened in the [draw.io](https://app.diagrams.net/?src=about) editor.
* `governancedsl/utils/`: This folder contains additional support for the definitions of exceptions, extensions of our metamodel (e.g., code-hosting platform extension), and data structure support for the parser.
* `UI/`: This folder contains a Gradio-based form editor for creating governance policies interactively:
    - See [`UI/README.md`](UI/README.md) for detailed information.
    - The form-based editor is available [here](https://besser-pearl.github.io/GovernanceDSL/).
* `tests/`: This folder contains the tests. There are three subfolders inside the `test_cases/` for the examples:
    - `invalid_examples/`: Here we define with our DSL different invalid policies (e.g., the required number of votes is negative).
    - `NL_examples`: Natural-language examples from [existing repositories](tests/test_cases/NL_examples/real_world/) and [artificial examples](tests/test_cases/NL_examples/artificial/).
    - `valid_examples`: Here we define with our DSL different valid policies, which can also come from `NL_examples/`.


## Tests

When contributing to incorporate new tests in natural language (`NL_examples/`) we recommend using the following template:

```
Original repo: URL (or we can also report "owner/name" if repository is from GitHub)
Access date: Date you accessed the repository
Reporter: -
Policy: If multiple, enter a new line for each.
```

### Prerequisite
- Python 3.11
- Recommended: Create a virtual environment
  (e.g. [venv](https://docs.python.org/3/library/venv.html),
  [conda](https://conda.io/projects/conda/en/latest/user-guide/tasks/manage-environments.html))
- Clone this repository
- Install the dependencies by referencing to the requirements files:

```bash
pip install -r requirements.txt
```

### Run Tests

From the project root directory, run all tests with:

```bash
python -m unittest tests.test_policy_creation -v
```

Or run a specific test:

```bash
python -m unittest tests.test_policy_creation.testPolicyCreation.test_majority_policy_creation -v
```

**Note:** Make sure you're in the project root directory when running the tests to ensure proper module imports.

## Contributing

For local setup, tests, and pull requests, see the [contribution guide](CONTRIBUTING.md).
The [project governance](GOVERNANCE.md) and [Code of Conduct](CODE_OF_CONDUCT.md)
explain how the project is run and how to participate.
