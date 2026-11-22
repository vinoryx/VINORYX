# VINORYX

VINORYX is the owner's existing Virtual Finance & Insurance platform. This workspace is its permanent local development and recovery workspace; source and history remain available without any AI subscription.

**Start with `README_START_HERE.md`, `AGENTS.md`, and `docs/PROJECT_HANDOFF.md`.** Durable status is in `docs/WORK_LOG.md`, `docs/RELEASE_AND_SOURCE_OF_TRUTH.md`, and `docs/DECISION_LOG.md`.

## Development status

- The complete authoritative/latest production source has not been identified.
- `R5.10.30-rc.7` is an explicitly labeled recovery baseline, not a claim about the live build. Its untouched original is preserved under ignored `archives/`; only a separately sanitized copy in `source/` is for development.
- The export includes an embedded Queue Alert implementation. It also references `/iphone-app.js` and `/manager-review.js`, which are absent from the supplied archive.
- The owner authorized branch-based local development and pushes of reviewed, non-sensitive changes to the private GitHub repository `vinoryx/VINORYX`.
- Production, live customer data, and deployment settings remain unchanged. Production deployment requires separate explicit approval.

See `docs/TEST_AND_ACCEPTANCE.md` for measurable non-regression gates and `docs/BACKUP_RESTORE.md` for recovery procedures.
