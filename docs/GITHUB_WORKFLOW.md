# GitHub engineering workflow

The public GitHub repository tracks the web entry, handoff tools and an encrypted archive of the native app. The existing private VINORYX Sites repository is the upstream for native changes. The archive manifest identifies the exact V49 and V150 source commits, the review candidate and the two HTML fixtures. [Native recovery](SOURCE_RECOVERY_V49.md) · [Archive manifest](../recovery/native/manifest.json)

1. Start from a current GitHub checkout, check local edits, and use the recovery guide to restore the native app when working on it. Confirm the active Sites deployment before selecting a baseline.
2. Work on a development branch. Review public changes for private data and keep decrypted source, HTML fixtures, credentials and deal data in private storage.
3. For public handoff changes, run `python3 scripts/check_structure.py`, `python3 -m unittest discover -s tests` and `python3 scripts/preflight.py --repo`. Inspect staged changes and run `python3 scripts/preflight.py --staged` before committing.
4. For native app changes, load the restored fixture environment and run the appropriate tests in the private checkout. Record the commit, scope, results and any device checks still outstanding.
5. Update the work log and version ledger when source or release status changes. Prepare a focused PR for public changes. Publish a native release only with owner approval for the exact candidate.
