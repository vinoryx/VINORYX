# VINORYX preservation status — 2026-11-22

## Verified

- Local workspace: `%USERPROFILE%\Documents\VINORYX`
- Original R5 reference bundle, standalone R5 HTML export, V59.8 package, V59.7 backup, and the supplied handoff archive have local preservation copies under `archives/`.
- The R5 HTML SHA-256 matches `docs/SOURCE_INTEGRITY.json`.
- The V59.8 and V59.7 HTML SHA-256 values match the supplied `SHA256SUMS.json`.
- The private GitHub repository `vinoryx/VINORYX` contains only GitHub's generic initial README commit on `main`; no application files were uploaded.
- Local Git is initialized on `recovery/r5.10.30-rc.7`; only the isolated, explicitly labeled recovery copy and reviewed development tools are candidates for the first upload. The existing remote history will be preserved and the first recovery commit/push is pending.
- The R5 working HTML and generated Queue Alert development build hashes match `docs/SOURCE_INTEGRITY.json`; all three owner-preview URL references in the development copy point to `example.invalid`. Original archived exports remain unchanged.
- A 100-ms Queue Alert sampler continues independently of notification dispatch in the inspected static code. The only code change so far is rate-limited frame-processing error-class logging; the stop-after-notification report remains unverified at runtime.
- Production and owner-preview URLs returned HTTP 401 to unauthenticated read-only requests.
- The ChatGPT desktop window inventory shows `VINORYX | Customer Presentation | R5.10.30-rc.7` is open. This confirms a window title only, not that the build is live or authoritative. Computer Use refused read-only binding with: “actions are blocked for this application by built-in safety policy.”
- Unauthenticated GETs to the main `/app`, `/admin`, and owner-preview `/ocr-proof.html` returned HTTP 401. No authentication bypass or permission change was attempted.
- A local heuristic scan found possible key-shaped and phone-shaped strings in unverified exports; no matching values were displayed or sent. See `docs/SECURITY_SCAN.md`.
- Source paths, original sizes/timestamps, and SHA-256 values for the preserved artifacts are recorded in ignored `archives\PRESERVATION_MANIFEST.csv`.
- The latest same-computer folder snapshot is `%USERPROFILE%\Documents\VINORYX_Backups\VINORYX_snapshot_20261122_123339`; it restored to a separate temporary directory with all file hashes and sizes matching.

## Not established

- Which artifact is the latest complete application source.
- The original source repository, Git history, branches, tags, or deployment provider.
- Live production build, current candidate, owner authorization for the deployment, or backend/auth/data dependencies.
- Whether missing `/iphone-app.js` and `/manager-review.js` assets exist in an authenticated source or deployment.
- The authenticated ChatGPT development workspace contents and running app state; UI inspection was blocked by the application's built-in safety policy.
- Whether local saved deals, membership records, or production data have a separately managed backup.
- Complete privacy, license, and secret-scan clearance for every application export; the reviewed R5 development files had no key/token/email-pattern hits, but heuristic review is not exhaustive and other snapshots remain quarantined.
- Local disk encryption status could not be confirmed; the local folder snapshot is not an off-device or verified encrypted backup.
- No off-device backup destination was available among mounted drive letters; off-device protection remains **NOT YET COMPLETE**.

## Handling

`archives/` and `backups/` remain excluded from Git and unchanged. The owner has authorized a separately scanned `source/recovery-baselines/R5.10.30-rc.7/` development copy. This copy is a recovery baseline, not an authoritative/latest source; do not deploy it or present it as production-equivalent. Raw archives, the owner brief, and any unreviewed content remain unuploaded.
