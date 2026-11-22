# Backup, Restore and Independence from AI Subscriptions

A folder inside `.copilot` or any coding assistant's cache is not a durable backup. Keep the permanent working folder in personal Documents (or another owner-controlled location), an approved private GitHub repository, and a second independent backup. Files stay available without an AI subscription, but cloud hosting, auth/database, domains and some third-party tools remain separate dependencies.

## Backup layers

**Layer A: Current source snapshot.** `archives/` contains untouched, ignored user exports and handoff material. `docs/SOURCE_INTEGRITY.json` records the R5 source hashes. The sanitized working copy under `source/` is an explicitly labeled recovery baseline, not a complete authoritative source: two external JavaScript files and any server code are missing.

**Layer B: Full Git history.** Git commits, branches and tags in the PERSONAL owner-controlled private repo. An independent `git bundle create <filename>.bundle --all` preserves committed Git objects/refs offline. A Git bundle does not preserve uncommitted changes, local secrets, ignored/untracked files, Git LFS objects not downloaded, production databases, or third-party hosted assets. Run `git bundle verify` and test clone to confirm recoverability. See `scripts/Backup-Git-History.ps1`.

**Layer C: Independent local backup.** `scripts/Backup-VINORYX.ps1` makes a dated local snapshot that includes the quarantined archives and handoff material as well as the reviewed development copy; keep that snapshot local and never upload it. Copy it to a second personal drive or encrypted personal backup outside the source computer. It is not a production backup or a guarantee of encryption. Never store unencrypted private/customer data in shared drives. A backup on the same physical disk is not independent protection.

**Layer D: Operational data (separate).** A backup of real deal/customer records, accounts, invitations, phone pairing or settings requires understanding the actual database/provider, its export/backup API, scopes and retention. Have the authenticated provider create encrypted backups separately with restricted access. Test restoring them in a safe isolated environment. Never commit these to Git.

**Layer E: Ownership inventory.** Keep a non-secret list of GitHub owner, host provider/team, domain registrar, DNS, login provider, data storage, renewal/cost status, recovery contacts. Secret credentials belong in a password manager, not these docs.

## Source recovery test (once complete repo exists)

1. Freeze and identify a verified known-good Git tag.
2. Export a full-history Git bundle and independently clone that bundle into a TEMPORARY directory.
3. Confirm expected committed files, branches/tags and exact commit; run tests using fictional data.
4. Confirm any external assets, config placeholders and package setup are documented.
5. Never overwrite the current source folder or production database as part of a restore test.
6. Record date, tested build, proof, missing dependencies and result in `docs/WORK_LOG.md`.

## Verified local recovery artifacts — 2026-11-22

- Latest snapshot: `%USERPROFILE%\Documents\VINORYX_Backups\VINORYX_snapshot_20261122_131910.zip`, SHA-256 `91664c7c34f3392d788fc9fd1ffcfe7842914c0e2b53ecc602a05a8ccf00aaab`. Extracted to a temporary directory; all 51 archived files matched their local source SHA-256 values. This archive includes local-only quarantined material; do not upload or share it.
- Latest Git history bundle: `%USERPROFILE%\Documents\VINORYX_Backups\VINORYX_git_all_20261122_131910.bundle`, SHA-256 `3cf39516534bf890c50217692c8c544a02dc5308766361220f416675958c14d6`. `git bundle verify` and a regular clone passed; clone recovered `recovery/r5.10.30-rc.7` at `7bbb93b568c7f33b1fbc3d50f354f534581dde9b`. The bundle contains committed history and refs only; it does not contain the quarantined local archives.
- Earlier independently verified snapshot and bundle remain at `VINORYX_snapshot_20261122_131509.zip` and `VINORYX_git_all_20261122_131509.bundle`; their recorded hashes and restore result remain valid.
- Both artifacts are on the same computer. Off-device protection is still incomplete.

## Everyday "before editing" safety habit

- Ensure `git status` is understood and you know what current source you are on.
- Create a narrowly named branch, e.g. `fix/queue-continuity`.
- Record the baseline SHA; make a local dated backup when changes are high risk.
- Run existing regression tests before editing, then after.
- Review diff and commit only specific verified files. Avoid `git add .` until secrets and file list reviewed.
- The owner has authorized ordinary branch-based development and pushes of reviewed non-sensitive files to the private recovery repository. Do not force-push. Never merge into a release branch, change live data, or deploy without explicit approval.
- Continue work later from `prompts/DAILY_CONTINUATION.md`.
