# VINORYX production-safe but fast engineering workflow

- `main` = owner-reviewed current repository state. **Do not equate main with ChatGPT Site v49** until v49 is actually imported and verified.
- Use `setup/...`, `import/...`, `fix/queue-...`, `fix/ocr-...`, `ux/...` branches. Small PRs and meaningful commits.
- Run `python3 scripts/verify_import.py` once after importing this starter, then `python3 scripts/preflight.py --staged` before commits. Automated PR checks are lightweight.
- `verify_import.py` checks the immutable original manifest; it reports expected differences after intentional edits. Run `python3 -m unittest discover -s tests` to test the preflight tool. The staged scan reads Git's index, not unstaged working-tree edits. Pattern checks cannot establish that files are free of secrets or customer data.
- Keep source/private archives out of Git until checked. A GitHub private repo is private access, not an encrypted secrets vault.
- Tests should prove behavior against an exact commit. Generated fixtures cannot prove real hardware/phone/TV behavior.
- Update WORK_LOG and VERSION_LEDGER when source/verified releases change. No fake version numbers; no manual v49 tag until source is actually recovered.
- Keep production unchanged unless owner explicitly approves exact candidate/deployment. No force push, no reset of database for code rollback.
- Use Copilot Pro **custom agents** for recovery/engineering/QA/design, **prompt files** for recurring tasks, **Copilot PR review** selectively for high-risk changes, **Codespaces** for browser builds/terminal where needed and **Issues/PRs** for durable tracking.
