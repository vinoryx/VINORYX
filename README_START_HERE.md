# VINORYX | Permanent Development Workspace

- **Workspace:** `%USERPROFILE%\Documents\VINORYX`
- **Private source repository:** `https://github.com/vinoryx/VINORYX`
**Production:** unchanged; no deployment is authorized by ordinary development permission.

VINORYX is already developed. Continue it; do not rebuild it, replace existing features, or claim that a recovery snapshot is the latest production source.

## Current source status

- The untouched R5.10.30-rc.7 export and related preservation material remain under ignored `archives/`.
- The owner authorized that export as a clearly labeled recovery baseline while a newer authoritative source is unavailable. Develop only from the separate, locally scanned copy under `source/`.
- The baseline contains embedded Queue Alert code, but also references `/iphone-app.js` and `/manager-review.js`, which are absent from the supplied archive. Keep those interfaces documented; do not invent replacements.
- Previously observed access limitations are recorded in `docs/PRESERVATION_STATUS.md`; do not retry those routes unless the owner supplies a newly authorized path.

## Working rules

1. Read `AGENTS.md`, `.github/copilot-instructions.md`, `docs/PROJECT_HANDOFF.md`, `docs/RELEASE_AND_SOURCE_OF_TRUTH.md`, `docs/TEST_AND_ACCEPTANCE.md`, and the latest `docs/WORK_LOG.md` entry.
2. Keep the preserved originals unchanged. Work in a recovery or focused fix branch and make a recoverable checkpoint before a meaningful source change.
3. Run local privacy/security checks before staging or pushing. Never push archives, credentials, customer records, or confidential employee information.
4. The owner authorized normal local edits, tests, development branches, commits, and pushes of reviewed non-sensitive files to the private repository. Do not force-push or rewrite history.
5. Production deployment, live-data migration, or release-branch promotion still requires the owner's explicit approval.
6. Preserve all approved financial calculations, OCR, Queue Alert, presentation, saved-deal, product, membership, store-mapping, and admin behavior. Use the acceptance gates in `docs/TEST_AND_ACCEPTANCE.md`.
7. Update `docs/WORK_LOG.md` before ending each session. Record test evidence and limits; never claim an untested device or production behavior.

## Recovery without AI

Use the local working copy and Git directly. Clone `vinoryx/VINORYX` with GitHub CLI/Git if needed; use the tested local snapshot or verified Git bundle to recover history. A source checkout does not recover production databases, account access, phone-provider setup, or hosting credentials; those remain separate owner-managed systems. See `docs/BACKUP_RESTORE.md`.
