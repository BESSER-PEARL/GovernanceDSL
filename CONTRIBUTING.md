# Contributing to GovernanceDSL

We welcome bug reports, feature proposals, code, tests, documentation, and
policy examples. Read the [project governance](GOVERNANCE.md) and [Code of Conduct](CODE_OF_CONDUCT.md) before contributing.

## Report an issue

Check for an existing report before opening an issue. For a bug, describe what
you expected, what happened, and how to reproduce it. Include a small `.gov`
file and the GovernanceDSL and Python versions when relevant. For editor
problems, include your browser and the steps you took in the form. Remove
secrets and private information from logs, screenshots, and policies before
sharing them. For a feature request, describe the governance rule or workflow
you want to express. [GovernanceDSL issues](https://github.com/BESSER-PEARL/GovernanceDSL/issues)

## Develop locally

Create and activate a virtual environment with Python 3.10 or later. From the
repository root, install the package in editable mode and run the test suite.

```bash
python -m pip install -e .
python -m unittest discover -s tests -v
```

| Area | Where to work |
| --- | --- |
| DSL syntax and parser | [ANTLR grammar and parser](governancedsl/grammar/) |
| Policy model | [Python metamodel](governancedsl/metamodel/governance.py) |
| Parser tests and policy fixtures | [Tests](tests/README.md) |
| Form editor | [Local editor setup](UI/README.md#running-locally) |
| Real-world policies | [Policy cookbook](tests/test_cases/NL_examples/real_world/README.md) |

If you change `govdsl.g4`, regenerate the checked-in Python lexer, parser, and
listener with ANTLR 4.13.2. For a cookbook contribution, link to the original
rule, include a `.gov` file, and verify the example outcome with the Decision
Engine when the recipe describes one.

## Submit a pull request

1. Create a focused branch from `dev` in your clone or fork.
2. Update the relevant tests and documentation when behavior changes.
3. Run the checks relevant to the change.
4. Open a pull request against `dev`. Explain the change and its motivation,
   link any related issue, and list the checks you ran. Include screenshots for
   editor changes when they help reviewers.

Adapted from LLM Agora and the [BESSER contribution guide](https://github.com/BESSER-PEARL/BESSER/blob/master/CONTRIBUTING.md).
