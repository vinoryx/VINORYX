# VINORYX continuous work log

## 2026-11-22 | GitHub Copilot Pro handoff bundle prepared
- Scope: Documentation/instructions/tools only. **No app source recovered, changed or deployed in this ZIP.**
- Reported repo: `vinoryx/VINORYX`, private, `main`, first commit `f95a247` in owner screenshot.
- Recorded target: Site v49, `0c60c24d0c31c2ddde57b4d601d0e02639496a2a`, NOT YET RECOVERED.
- Added: AGENTS.md, Copilot instructions, targeted rules, 4 custom agents, 7 reusable prompts, docs, preflight verification, local Git bundle tool, lightweight GitHub workflow and issue/PR templates.
- Checks: Handoff package hashes verified at build time; Python scripts run locally against synthetic/empty test repo. No live VINORYX application tests.
- Next: owner imports repo-ready content to isolated branch; v49 export/recovery remains separately blocked pending authorized Site source access; prepare Queue/OCR test harness based on exact source after recovery.

## 2026-11-22 | Copilot Pro handoff bundle installed (Codespace setup)
- Branch: `setup/copilot-pro-handoff` (created from `main`, `f95a247`)
- Files staged: 38 new (719 insertions), no deletions
- Tests: `scripts/check_structure.py` PASS, `scripts/preflight.py --staged` PASS (38 files, 0 matches)
- Security review: configured preflight patterns found no matches; this was not a comprehensive secrets/PII review.
- Changes committed and ready to push
- Status: Ready for PR review; v49 source recovery remains blocked on authorized export access
- Next: Push to remote, open PR for review, then merge to `main`

## 2026-11-22 | Verification hardening and research
- Starting point: synchronized `main` to merge commit `c77b911`; working tree was clean. Working branch: `improve/verification-and-research`.
- Restored the two original bundle dotfiles missed during installation; expanded structure checks, added preflight regression tests and CI execution, and updated the README and source-backed research.
- Preflight now scans staged Git blobs rather than unstaged file contents and blocks nonexistent quarantine paths. Pattern scans remain heuristic and do not certify absence of secrets or customer data.
- Recovery blocker: the exact v49 commit was absent from the local Git object database and GitHub's repository commit API; only the handoff ZIP was found in the workspace and available attachment directory. The documented site returned HTTP 401 without authentication; the ChatGPT Space URL returned HTTP 200 but this does not establish access to source. No authorized native export was obtained.
- Verification: 3 preflight regression tests PASS; expanded structure check PASS; repository and staged pattern scans PASS (not comprehensive privacy audits). `verify_import.py` reports five intentionally changed original bundle files, as expected; it is not an application test. GitHub Actions results are pending a PR or manual run.
- Production: unchanged. Next: obtain an owner-authorized complete v49 export and validate its provenance before importing or testing the application.

## 2026-11-22 | ChatGPT bridge and historical export
- Starting point: `main` at `1db18db`; branch `recovery/bridge-handoff`. The bridge installer verified all 16 manifest entries, installed its additive instructions and documents with zero conflicts, and copied five artifacts into the ignored local recovery directory. The private directory also has a local Git exclude to protect it across branch changes; it is not an independent backup.
- The R5.10.30-rc.7 HTML is 7,039,556 bytes and matches the sole HTML member of its supplied ZIP by SHA-256 (`9a2a09c1abb844476f2673585ece8480fa5b54d943b323948c580fcd6d0f83db`). It is historical reference code, not verified Site v49. The v42 archive is an older reference.
- Static inspection identified missing `/iphone-app.js`, `/manager-review.js`, `/iphone-app.css`, `/manifest.webmanifest`, and `/icons/vinoryx-180.png`. Node syntax checks passed for 120 inline scripts without executing them. Runtime, integrations, finance, Queue, OCR and presentation are untested; no production access or deployment occurred.
- The private preflight flagged three large files for review. Additional local heuristic scans of text files and archive text entries found possible contact-shaped matches, not verified identities; binary entries were not scanned. Do not commit the originals or assume they contain no sensitive data. The existing remote `recovery/r5.10.30-rc.7` branch contains a prior reference copy; its claimed sanitization has not been independently established in this session.
- Added reusable offline inline-script syntax checks with fictional fixtures. Six local tooling tests and the expanded structure check passed; staged pattern scanning is heuristic and is not a comprehensive privacy review.
- Exact v49 remains blocked pending an owner-authorized complete export with source provenance and dependencies. Keep ChatGPT product decisions and GitHub changes connected manually via `docs/CHATGPT_GITHUB_SYNC.md`; no automatic sync has been established.

## 2026-11-22 | Historical application offline preview
- PR #3 merged as `fc6043f`; clean `main` fast-forwarded and branch `dev/local-recovery-preview` created. Original R5.10.30-rc.7 HTML and ZIP matched their recorded SHA-256 values.
- Created a local owner-downloadable ZIP containing the five preserved recovery artifacts. ZIP integrity and the two original member hashes passed. The archive is ignored and not encrypted; an independent backup exists only after the owner downloads and stores it safely.
- No matching missing dependencies were found in the supplied R5 ZIP, v42 ZIP, workspace or tracked tree of the historical recovery branch. No unauthenticated live-site requests were repeated.
- Added an offline local preview of the original HTML with the remote base changed only in the served response and restrictive browser network policy. Port 4173 was verified as a private Codespaces forward. No source was called v49 and no production deployment occurred.
- Headless Chromium with isolated fictional data rendered Manager Controls and the Group 1 customer presentation. Five browser checks passed: Manager/OCR/Queue control and package-lane presence, manual product and finance/tax input, customer presentation launch, external-window guard, and subsequent customer-name synchronization. One recall regression is TODO: after saving a fictional name and changing it, Recall # reported success but retained the changed name; the original name had been observed in local storage. This is a historical offline observation, not a confirmed live-site defect.
- OCR recognition, product mappings, finance/tax/SPP calculations, package amounts, physical Queue capture and phone delivery, full saved-deal behavior and signing remain untested or blocked. `/iphone-app.js`, `/manager-review.js`, `/iphone-app.css`, `/manifest.webmanifest` and `/icons/vinoryx-180.png` remain unavailable.
- Next: obtain the complete owner-authorized native Site v49 source and its dependencies; assess the recall finding on the verified build before making production-relevant changes. See `docs/HISTORICAL_PREVIEW.md` for preview restrictions.

## 2026-11-22 | Synthetic Queue continuity and offline OCR safety
- Branch `improve/queue-continuity-proof` starts from historical preview commit `ee37dedec6448699051e919f78549649778aed62`; `main` remains `fc6043f`. The exact v48 and v49 commits remain unavailable locally. No v47/v48/v49 integration or production deployment was performed.
- Read the full upgrade directive, supporting priorities, supplied concept and five screenshots; all nine review-kit manifest entries passed SHA-256 and size verification. The supplied concept is now available separately on the private offline preview; it is not the application. The original HTML and ZIP matched their recorded SHA-256. Restricted the private recovery directory and backup to owner-only filesystem permissions; the backup is still unencrypted.
- Added synthetic browser regressions exercising the original embedded Queue monitor in one iframe and testing the offline OCR error path. In one headless Chromium run, three 8x8 synthetic changes inside a 100x100 crop were detected in 404, 391 and 410 ms, across compact/acknowledge/restore. This is not a real-screen, phone, audible-sound, sleep or long-duration acceptance test. OCR runtime assets are absent from the HTML-only R5 ZIP and the offline server; a fictional import reported the failure and retained the test customer and base payment. Real OCR accuracy and the reported 10th import remain blocked.
- Browser suite: 8 passed, 1 known TODO assertion still fails for fictional saved-customer recall. The TODO is not a production conclusion. Concept tabs passed basic navigation; six tooling tests, structure checks and syntax checks for 120 historical inline scripts passed. No application source or customer presentation was modified.
- Preview: private Codespaces port 4173 serves `/app` (historical HTML) and `/concept` (owner-supplied standalone proposal); both are offline and must not be used for real deals. New evidence and limitations are in `OWNER_RELEASE_PROOF.md`, `FEATURE_PRESERVATION_MATRIX.md`, `QUEUE_OCR_REGRESSION.md`, `UX_BENCHMARKS.md` and `DESIGN_DIFF_REVIEW.md`.
- Next: obtain the complete owner-authorized v49 source, OCR runtime and original regression fixture; verify provenance, then reproduce Queue continuity, deal-switch isolation, recall and real OCR timing before modifying the actual application.

## 2026-11-22 | Historical recall, Queue retry and Manager candidate
- Branch `improve/queue-continuity-proof`; source is the incomplete R5.10.30-rc.7 export, not Site v49. The SHA-256 verified original is unchanged; candidate changes are generated in memory and remain separately identifiable.
- The previous recall test assumed active-deal recall was an undo. The historical archive saves the current deal before recall. Both original and candidate passed tests for this behavior and for switching deals and restoring fictional customer, vehicle, finance term/APR/base payment and VSC/GAP selections. No recall application bug was claimed or changed.
- Reproduced a separate transient Queue canvas-read failure that loses a pending changed frame if no new capture frame arrives. The candidate retries that sample, preserving existing health/error handling; synthetic regression fails on the original and passes on the candidate. Retry state is cleared at monitoring and crop transitions. This is not proof of the reported real-world post-notification failure; physical capture, phone delivery, sound, output failures and long sessions remain unverified.
- Manager-only candidate styling raised product-name size from 13 to 14 px and row gap from 2 to 3 px, retaining 30 px row height in the measured view. Matched fictional-data screenshots at 1440x900 are private ignored files `manager-before.png` and `manager-after.png`; tested the vertical product lane at 1440, 1024 and 768 px. No customer presentation change was intentionally made; full slide/animation preservation is not certified.
- Candidate browser suite: 13 PASS; original recall checks: 2 PASS. Synthetic OCR image preparation passed at 1920x1080, 3440x1440 and 3440x1140, without recognition. The actual OCR runtime, original 14,866,915-byte PNG, tenth-import reproduction and v49 source remain unavailable. Six Python tooling tests, structure check and 120 original inline-script syntax checks passed.
- Private `/app` and `/candidate` previews use fictional data only and block integrations. No production deployment. Privacy preflight is heuristic, not certification. Next: obtain the owner-authorized complete v49 source, OCR assets and original regression fixture; verify provenance and port/test only applicable changes.

## 2026-11-22 | Historical local OCR and capture regressions
- PR #4 was merged at `e0c66c4`; `main` was fast-forwarded and branch `improve/historical-ocr-runtime` created. Its 13 browser regressions passed in default isolated mode. Original R5.10.30-rc.7 remains unchanged and is not v49.
- Added pinned development-only Tesseract.js 5.1.1, core 5.1.1 and English traineddata, with an opt-in same-origin asset allowlist for the private preview. The separate original VIN-specialized model is missing. Default mode still returns 404 for OCR and blocks network connections.
- Real OCR on a generated screenshot reproduced a buyer contaminated by a neighboring Term label and a missed co-buyer. Candidate-only spatial/confidence guards correct these demonstrated cases without replacing the OCR or finance engines. A low-confidence co-buyer is left empty.
- Eight local OCR browser checks passed: upload; simulated one-click clipboard, paste and undo; permission failure; stale clipboard and delayed OCR deal-switch guards; synthetic 1920x1080, off-center 3440x1440 and scaled 3440x1140 JPEG, cropped table and mild blur; twelve sequential same-session imports preserving manager correction and quoted payments. Twelve synthetic runs reused one worker; first 3,435 ms, subsequent 2,520–2,972 ms in one run. Renderer-only JS heap is not total/WASM memory. These are not real-device or real-Darwin acceptance results.
- Fictional source quote amounts were retained. $701.93 minus $620.71 is $81.22; $31.03 plus $50.18 is $81.21. The one-cent discrepancy is recorded for review; no finance formula was changed and an automatic manager warning remains unverified.
- Exact v49, the original 14,866,915-byte PNG and specialized VIN model remain unavailable. The reported tenth-import stall, worker-hang recovery, real Windows clipboard, physical device, Zoom and production behavior remain unverified. Next: obtain those authorized assets, reproduce the stall and validate manager-only discrepancy/readiness against complete source before porting.
- During preview verification the Codespaces port was unexpectedly reported **public** after earlier private checks. It was changed back to private and the server briefly stopped; the actual exposure duration and whether anyone accessed it are unknown. Only fictional test data was entered, but the historical source is sensitive.

## Future session template
- Date, engineer/tool:
- Repo branch and before/after commits:
- Files changed:
- Tests actually run (pass/fail/blocked/untested):
- Security/privacy review:
- Preview or deployment status:
- Rollback/restore point:
- Exact next task / blocked dependency:
