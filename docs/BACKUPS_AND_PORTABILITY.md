# Backups that survive Copilot and subscription changes

GitHub stores **committed source**, not uncommitted Codespace work, deployed Site backend databases, user accounts, production keys, or all releases automatically. Keep all layers separate.

1. Maintain a **Windows local clone** of `vinoryx/VINORYX`, update via `git fetch`/`git pull`, verify branch and commit.
2. Generate a **Git bundle backup** with `python scripts/backup_git_bundle.py --dest <OWNER_BACKUP_FOLDER>`. It writes `.bundle` and SHA-256; verify by checking bundle and cloning into an empty temp folder. Copy the bundle to a **different device or encrypted cloud folder**. If it stays on C:, it is not off-device.
3. Keep the GitHub clone or bundle containing the encrypted archive and an independent copy of the offline recovery key in separate locations. Follow the [native recovery guide](SOURCE_RECOVERY_V49.md) to verify and restore them. Keep other sensitive exports encrypted in private storage. Previously observed R5 backups may include staff contacts or flagged credential-like strings.
4. Store production DB/account/deal backups through the actual hosting/data provider's supported backup/export, with appropriate authorization. A source ZIP cannot recover them by itself.
5. Periodically perform a restore drill: new temporary folder, clone from Git bundle, run repo tests, restore sandbox data separately. Record date/hash/outcome in WORK_LOG.

If subscription ends: `git clone https://github.com/vinoryx/VINORYX.git` remains possible while you maintain access to GitHub, and a `git bundle` can restore Git history without relying on GitHub at all.
