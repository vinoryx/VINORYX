# VINORYX | Durable Work Log

**Purpose:** Keep the state of the project on disk and in the repo, not only in a chat history. Append a dated entry after every meaningful AI session and before ending any session.

## 2026-11-22 — Initial handoff kit

- **State:** Handoff package assembled from a user-provided HTML export ZIP, existing AGENTS.md and owner brief. NO app code changed, GitHub repo NOT created, no deployment performed.
- **Observed export:** R5.10.30-rc.7 / 2026-11-21. One 7,039,556-byte HTML file; references `/iphone-app.js` and `/manager-review.js` not present in supplied ZIP. Hashes in `SOURCE_INTEGRITY.json`.
- **Unknown:** live build, actual repository, source completeness, local `F&I VFI Presentation` contents, hosting access, auth/database backing, whether any tests pass.
- **Next actions:** connect this workspace in Copilot; read instructions; locally verify checksums; privacy review; discover actual source and existing Git history; create personal private GitHub repo only when vetted; establish independent backup.
- **Production:** Unchanged.

## Append new entries using this template

### 2026-11-22 / 12:30 CST / Copilot / Phase 2 preservation
- Source commit / branch / build: No authoritative Git checkout or source commit found. Preserved R5.10.30-rc.7, V59.8, and V59.7 as unverified, quarantined snapshots.
- Goal, baseline and exact files inspected: Read the supplied handoff/instructions, current `F&I VFI Presentation` inventory, Desktop V59.8 package, local manifests, and documented deployment URLs. Original folders and deployment were not modified.
- Files modified (or none): Created `%USERPROFILE%\Documents\VINORYX`; copied source packages and handoff docs; added `docs/PRESERVATION_STATUS.md`, `docs/FEATURE_INVENTORY.md`, `docs/KNOWN_ISSUES.md`, `docs/ROADMAP.md`, and `docs/SECURITY_SCAN.md`; updated `README.md`, `.gitignore`, `docs/SOURCE_INTEGRITY.json`, `docs/RELEASE_AND_SOURCE_OF_TRUTH.md`, `docs/OWNERSHIP_AND_DEPENDENCIES.md`, and this log. Exact source-copy paths and hashes are in ignored `archives\PRESERVATION_MANIFEST.csv`.
- Tests: PASS — 4/4 R5/V59.8/V59.7 source-artifact hashes and sizes match their supplied manifests. PASS — snapshots `%USERPROFILE%\Documents\VINORYX_Backups\VINORYX_snapshot_20261122_123024`, `%USERPROFILE%\Documents\VINORYX_Backups\VINORYX_snapshot_20261122_123232`, and `%USERPROFILE%\Documents\VINORYX_Backups\VINORYX_snapshot_20261122_123339` each restored to separate temporary directories with matching hashes and byte counts; the latest contains 45 workspace files plus its manifest. Temporary restore copies were removed after verification. PASS — final heuristic scan of 31 non-quarantined local files found no configured secret/email/phone/absolute-user-path patterns. The supplied `Verify-Workspace.ps1` could not execute under the current PowerShell execution policy; equivalent checksum checks were run inline. No application behavior tests were run.
- Security/privacy/data implications: Local heuristic scan found possible key-shaped strings and phone-shaped strings in unverified exports; exact values were not displayed or reviewed. No application files were uploaded; the new private GitHub repository is empty. Do not upload exports until locally reviewed. Disk encryption could not be confirmed; snapshot is a same-computer folder copy, not an off-device/verified-encrypted backup.
- Owner decision needed: Provide owner-authenticated access or exact location of the original source repository and deployment history; review possible secret-pattern matches locally before any export upload.
- Backup and restore checkpoint: Local folder snapshot at `%USERPROFILE%\Documents\VINORYX_Backups\VINORYX_snapshot_20261122_123024` and hash/restore verification completed as above. No second drive/cloud destination was used; off-device protection is incomplete.
- Deployment: Production unchanged. Shared and owner-preview URLs returned HTTP 401; no login bypass attempted.
- Next smallest safe task: Identify the authorized source-repository and hosting accounts, then inspect current release/candidate metadata read-only and locate the two missing external scripts.

### 2026-11-22 / 12:37 CST / Copilot / Authenticated ChatGPT access check
- Source commit / branch / build: No commit or source access. The ChatGPT desktop window inventory displayed `VINORYX | Customer Presentation | R5.10.30-rc.7`; this is window-title evidence only.
- Goal, baseline and exact files inspected: Checked the owner-provided main app, admin, and OCR-proof URLs with unauthenticated read-only GETs. Attempted read-only Computer Use binding to the existing ChatGPT window.
- Files modified (or none): Updated `docs/PRESERVATION_STATUS.md`, `docs/RELEASE_AND_SOURCE_OF_TRUTH.md`, and this log. No application source changed.
- Tests: BLOCKED — Computer Use refused access with “actions are blocked for this application by built-in safety policy.” Unauthenticated GETs to main `/app`, `/admin`, and owner-preview `/ocr-proof.html` returned HTTP 401. No login, permission change, or bypass attempted.
- Security/privacy/data implications: No credentials or private content were read or transmitted. The window title does not prove that R5.10.30-rc.7 is current or authoritative.
- Owner decision needed: Provide an authorized source export/read-only connection from the ChatGPT development workspace, or inspect/export the project through its normal owner controls.
- Backup and restore checkpoint: Existing local preservation copies and snapshots unchanged.
- Deployment: Production unchanged; no deployment or access changes.
- Next smallest safe task: Use the ChatGPT workspace's normal owner export/source controls to provide the current project source and deployment metadata locally; then reconcile it against the quarantined snapshots before any upload.

### YYYY-MM-DD / HH:MM / Agent or tool / Ticket
- Source commit / branch / build:
- Goal, baseline and exact files inspected:
- Files modified (or none):
- Tests: Pass/Fail/Blocked/Untested with evidence:
- Security/privacy/data implications:
- Owner decision needed:
- Backup and restore checkpoint:
- Deployment (Production unchanged OR explicit approved URL + build):
- Next smallest safe task:

### 2026-11-22 / 13:03 / Copilot / Recovery development
- Source commit / branch / build: No authoritative upstream commit found. Commit `54b721c221ca353779456851f6572e340ec60582` is pushed on `recovery/r5.10.30-rc.7`; R5.10.30-rc.7 remains a recovery baseline only.
- Goal, baseline and exact files inspected: Read the required project handoff, release, backup, test and work-log files plus active development rules. Confirmed local Git was absent and the R5 source ZIP contains one 7,039,556-byte HTML matching the preserved SHA-256. Static inventory found 123 script tags (121 inline, 2 external), 55 style blocks and 506 unique IDs. `/iphone-app.js?v=20261122-install-2` and `/manager-review.js` remain absent.
- Repository discovery update: Although initially reported empty, `origin/main` has a single GitHub-generated initial commit with only a generic README. It was preserved; `main` remains unchanged. The reviewed recovery commit was pushed to a separate branch and its remote SHA verified.
- Files modified: Updated `AGENTS.md`, `.github/copilot-instructions.md`, `README.md`, `README_START_HERE.md`, `prompts/FIRST_COPILOT_MESSAGE.md`, `prompts/DAILY_CONTINUATION.md`, `prompts/GITHUB_PRESERVATION_BRIEF.md`, `docs/DECISION_LOG.md`, `docs/FEATURE_INVENTORY.md`, `docs/ROADMAP.md`, `docs/BACKUP_RESTORE.md`, `docs/TEST_AND_ACCEPTANCE.md`, `docs/SECURITY_SCAN.md`, `docs/KNOWN_ISSUES.md`, `docs/PRESERVATION_STATUS.md`, `docs/RELEASE_AND_SOURCE_OF_TRUTH.md`, `docs/SOURCE_INTEGRITY.json`, and backup/security scripts. Added `scripts/Sync-Embedded-QueueAlert.ps1`, `tests/Test-QueueAlertLifecycle.ps1`, the separately isolated R5 working HTML, extracted Queue Alert source and checked-in generated development build. The archived original remains unchanged and ignored.
- Tests: PASS — original R5 ZIP and HTML hashes unchanged; development copy hash `ffb4a179c2781d85e32af8a48822362b626452ead8c16acafe335af793c8d003`; original embedded Queue Alert payload matches its recorded hash; generated Queue Alert build hash matches the manifest and embeds the current component exactly. PASS — inline static assertions for acknowledgment, continued 100-ms sampling, output/sampling separation, rate-limited error-name diagnostics and manager minimize retention. PASS — PowerShell syntax parser for all scripts/tests and JSON manifest parse. PASS — final staged-file scan of 39 files found no key/token/email/credential patterns; phone-shaped findings were 28 in each of the R5 development HTML and generated build, plus one checksum false positive in `queue-alert.html`, all reviewed with values masked. `git diff --cached --check` reports inherited trailing whitespace in the preserved HTML sources; those source bytes were intentionally not normalized. BLOCKED — direct `.ps1` file execution is disabled by the machine's PowerShell execution policy; no policy bypass was attempted. Equivalent checks and the generated build were performed with ordinary inline PowerShell commands. UNTESTED — real browser screen capture, monitoring duration/background scheduling, PC audio, phone delivery, work-PC restrictions, and missing external integrations.
- Security/privacy/data implications: The development copy replaces all three owner-preview base/link references with `example.invalid`; the original export remains byte-for-byte unchanged. No archives, owner brief, customer records, credentials, or raw ZIPs have been staged or uploaded. The earlier Google/AWS heuristic findings were not reproduced in either the preserved R5 HTML or its one-entry source ZIP; documented as unresolved rather than declaring the full source safe.
- Owner decision needed: None for the authorized local recovery branch and reviewed non-sensitive private-repository push. Production deployment, live-data changes and release promotion still require separate explicit approval.
- Backup and restore checkpoint: Created `%USERPROFILE%\Documents\VINORYX_Backups\VINORYX_snapshot_20261122_131509.zip` (SHA-256 `e25f363ed2f96e67c17570a58214eb5752e9e0973304375fe6f90d69b7db1ffe`) and restored it to a temporary directory; all 51 files matched workspace SHA-256. Created `%USERPROFILE%\Documents\VINORYX_Backups\VINORYX_git_all_20261122_131509.bundle` (SHA-256 `587fcf68c9f2f769aa0f87b795d73ae4022e777ece16921e175fc7443319010a`); `git bundle verify` and a regular clone passed, restoring recovery branch `6c8ea6ade3cfffcdb8a2c6a56434a135405cac09`. A mirror clone was blocked by the local `safe.bareRepository=explicit` setting, so verification used a normal clone without changing Git security settings. Both backups are on the same computer; off-device backup remains incomplete.
- Deployment: Production unchanged; no production/preview access attempts were repeated.
- Next smallest safe task: Continue Queue Alert runtime investigation on a new isolated branch when a safe browser-capture test setup is available; first reproduce the reported post-notification stall. Off-device backup remains incomplete.

### Backup refresh / 2026-11-22 13:19 CST
- Source commit at backup: `7bbb93b568c7f33b1fbc3d50f354f534581dde9b` on `recovery/r5.10.30-rc.7`.
- Snapshot: `%USERPROFILE%\Documents\VINORYX_Backups\VINORYX_snapshot_20261122_131910.zip`, SHA-256 `91664c7c34f3392d788fc9fd1ffcfe7842914c0e2b53ecc602a05a8ccf00aaab`; restored 51 files and verified every file's SHA-256 against the source workspace.
- Git bundle: `%USERPROFILE%\Documents\VINORYX_Backups\VINORYX_git_all_20261122_131910.bundle`, SHA-256 `3cf39516534bf890c50217692c8c544a02dc5308766361220f416675958c14d6`; `git bundle verify` and normal clone both passed at the source commit above.
- Scope: Local-only snapshot and Git bundle remain on the same computer. The snapshot includes quarantined archives and handoff data; do not upload it. The bundle contains Git history/refs, not ignored archives. Off-device backup remains incomplete.
