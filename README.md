# VINORYX

## Automotive F&I software for dealerships

I’m Christopher Craig, founder and president of VINORYX. I built VINORYX from firsthand dealership and virtual F&I experience. It brings deal preparation, payment review, and customer presentations into one workflow for teams working remotely or at the dealership.

| Step | What dealership teams can do |
| --- | --- |
| Prepare the deal | Review deal details for cash, dealer-financed, and outside-financed purchases. |
| Review figures | Check payment or out-the-door figures and review optional products before presenting. |
| Present options | Walk customers through their choices on a virtual appointment or in person at the dealership. |

## First dealership pilot

I’m preparing a pilot using fictional deals to measure prep time, payment accuracy, and how easily another team can use the workflow. Dealership leaders interested in a five-minute walkthrough can reach me at [chriscraig@vinoryx.com](mailto:chriscraig@vinoryx.com).

[VINORYX website](https://vinoryx.com) · [LinkedIn](https://www.linkedin.com/in/christopher-craig-2630a117a/)

## Repository overview

VINORYX is a personally developed Virtual Finance & Insurance platform designed
to simplify the automotive F&I transaction from deal preparation through
customer presentation and signing handoff.

The intended workflow is: **receive deal → import Darwin screenshot → verify
deal → personalize a Zoom presentation → explain products → compare protection
packages → confirm selections → complete signing handoff**.

## Native source and test fixtures

The encrypted recovery archive in this repository contains the committed V150 application, the exact V49 source tree, the review candidate and both private native HTML test fixtures. The manifest records each Git revision and both fixture hashes. Open the restore instructions when starting a new Codex session. [Native recovery](docs/SOURCE_RECOVERY_V49.md) · [Archive manifest](recovery/native/manifest.json)

The public web entry continues to route visitors to the protected VINORYX platform. The restored application and its regression tests run in a private working directory.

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
`python3 scripts/preflight.py --staged` before committing. For application checks, load the restored fixture environment and run the native
tests from the private checkout. The owner approves the exact production release.

For a local historical HTML export, `python3 scripts/check_recovered_syntax.py
<path-to-html>` checks inline JavaScript syntax with Node.js without executing
it. This is not a browser, security, integration, or provenance test.
