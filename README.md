# VINORYX

VINORYX is a personally developed Virtual Finance & Insurance platform designed
to simplify the automotive F&I transaction from deal preparation through
customer presentation and signing handoff.

The intended workflow is: **receive deal → import Darwin screenshot → verify
deal → personalize a Zoom presentation → explain products → compare protection
packages → confirm selections → complete signing handoff**.

## Development status

The tracked main branch contains development instructions and handoff tools,
**not the verified native application source**. An older HTML export is held
locally as a private recovery reference, not as v49. The requested source is ChatGPT
Site v49, recorded commit `0c60c24d0c31c2ddde57b4d601d0e02639496a2a`.
Its recovery and verification are pending; older exports are not substitutes.
See [source recovery](docs/SOURCE_RECOVERY_V49.md) and the
[work log](docs/WORK_LOG.md) for evidence and progress.

## Engineering priorities

- Reliable Queue Alert and accurate, reviewable Darwin screenshot imports.
- Financial and product integrity, with clear distinction between quotes,
  estimates, missing values, and zero.
- Personalized customer presentations, protection-package comparisons,
  efficient Manager controls, and a dependable signing handoff.
- Secure admin controls, mobile compatibility, testing, and performance.

Preserve the established stainless-steel, brushed-titanium, carbon-fiber, and
lightning-blue staff design and the approved Group 1 customer presentation.
Do not treat these priorities as proof that any feature has been tested here.

## Working in this repository

Read [AGENTS.md](AGENTS.md), the [feature regression matrix](docs/FEATURES_AND_TESTS.md),
and [GitHub workflow](docs/GITHUB_WORKFLOW.md) before making changes.
Use fictional test data and never commit customer information or credentials.
Run `python3 scripts/check_structure.py`, `python3 scripts/preflight.py --repo`,
and `python3 -m unittest discover -s tests` for the handoff tooling; run
`python3 scripts/preflight.py --staged` before committing. These checks do not
validate the missing application. No production deployment is authorized by
this repository setup.

For a local historical HTML export, `python3 scripts/check_recovered_syntax.py
<path-to-html>` checks inline JavaScript syntax with Node.js without executing
it. This is not a browser, security, integration, or provenance test.
