# Source of Truth, Version History and Releases

**Not yet established:** authoritative application source/history, deployed version/commit, current candidate, release hosting scope, auth/storage owners, current backend components, or live Queue Alert version. The local recovery workspace and private recovery repository are separate from the unknown original source history.

**What we do have:** One user-supplied export archive containing a single HTML file with `<meta name="vinoryx-build" content="R5.10.30-rc.7 / 2026-11-21">`, HTML title still `VINORYX | V59-based Studio 1`, size 7,039,556 bytes; a ZIP archive and comprehensive owner brief. Source hashes are in `docs/SOURCE_INTEGRITY.json`.

**Missing in this export:** The HTML references root absolute scripts `/iphone-app.js?v=20261122-install-2` and `/manager-review.js`, not bundled in the supplied ZIP. It has an external `<base href>` targeting the owner-preview domain. Therefore double-clicking the HTML on another PC may not reproduce all functionality, especially offline. Treat this as an incomplete reference export, not a verified portable build.

## Reconcile newer source when available

1. Continue local work on the authorized recovery branch; preserve all existing Git history and never copy an older export over verified newer source.
2. Do not retry the already-recorded unauthenticated production/preview or Computer Use checks. Newer source may be reconciled only when supplied through a newly authorized owner path.
3. Compare any newly recovered source, release metadata and external assets against this labeled recovery baseline. Keep production and live data read-only.
4. Inventory required scripts, assets, API dependencies, database/auth and build steps. Do not assume the browser export is complete or fabricate missing behavior.
5. Update the release ledger and work log with evidence, hashes, tests and remaining gaps. No production change without separate explicit owner approval.

## Release ledger template

| Version | Commit SHA | Origin | Tested | Owner approved | Live URL | Recovery point |
|---|---|---|---|---|---|---|
| R5.10.30-rc.7 | UNVERIFIED | User HTML export only | No | No | Unverified | Local ZIP + SHA-256 |

For future approved releases add real commit, evidence, tag, owner approval and exact URL here. Do not create entries claiming deployment without evidence.

**Deployment rule:** production changes require a preview of the exact candidate and explicit owner approval. Roll back CODE separately from DATA, preserving all later accounts, deal corrections, settings and invited users. Code-only restore does not roll back live databases.

## 2026-11-22 preservation inventory

- The Documents workspace was created at `%USERPROFILE%\Documents\VINORYX`. The original `F&I VFI Presentation` folder and Desktop candidate were not modified.
- The R5.10.30-rc.7 HTML and its original one-HTML source ZIP are preserved under ignored `archives/`. Their SHA-256 values match the supplied integrity record. The HTML still references `/iphone-app.js` and `/manager-review.js`.
- The Desktop V59.8 package and V59.7 HTML backup are preserved under `archives/candidates/V59.8/`; their hashes match its local manifest. The package report labels V59.8 development-only and lists uncompleted native acceptance.
- A November 22 handoff document reports shared v48 and private v49 commit IDs and 655 passing tests. These are recorded claims, not independently verified repository or deployment facts. The 14,866,915-byte tenth-import timeout remains reported unresolved.
- No Git history was found in the examined project folders. The authenticated GitHub account `vinoryx` had no VINORYX repository before this work; the private `vinoryx/VINORYX` has a `main` branch containing only GitHub's generic initial README. The separately pushed recovery branch `recovery/r5.10.30-rc.7` is at `54b721c221ca353779456851f6572e340ec60582`; the existing main history was preserved and left unchanged.
- The documented shared-site and owner-preview URLs returned HTTP 401 without authentication. Production build, provider, data/auth dependencies, and owner control of those deployments remain unverified. Do not attempt to bypass access controls.
- The local ChatGPT window inventory shows a window titled `VINORYX | Customer Presentation | R5.10.30-rc.7`; this title alone does not establish that it is current or authoritative. Computer Use read-only binding was refused by the application's built-in safety policy. Unauthenticated GETs to `/app`, `/admin`, and owner-preview `/ocr-proof.html` also returned HTTP 401.

## 2026-11-22 authorized recovery development

- The owner authorized development from R5.10.30-rc.7 as an explicitly labeled recovery baseline, without claiming it is current or complete. Original exports remain preserved and unchanged.
- A separate development copy replaces the three owner-preview base/link references with `https://example.invalid/`. Its hash, the extracted Queue Alert source hash, and the generated Queue Alert development build hash are recorded in `docs/SOURCE_INTEGRITY.json`.
- The isolated Queue Alert change adds rate-limited error-class diagnostics; it does not claim to resolve the reported notification-related monitoring stall. A static lifecycle test checks the watcher, sampling/dispatch separation, acknowledgment, minimize behavior, and reviewed build hash.
- Missing `/iphone-app.js` and `/manager-review.js` assets remain unidentified; no replacement behavior was fabricated.
- Local/private remote branch `recovery/r5.10.30-rc.7` now contains the first reviewed recovery commit above. No production deployment or live-data changes occurred.
