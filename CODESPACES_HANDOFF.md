# VINORYX native source handoff

This development snapshot is based on Site v50, native commit `6ec35ec42862944f5119408223859067a8f4cb9d`. The latest confirmed production source is Site v48, `63a2dad884d00bd0ca07aea0c12a11f7211864e4`. Reconcile the snapshot against active GitHub development before merging or publishing.

The private contact roster stays outside Git. Import it using the authorized owner UI or configure `PRIVATE_CONTACT_SEED` as a runtime secret. The source snapshot omits the roster-dependent test and retains synthetic contact coverage. Existing production data and secrets are managed separately.

Use Node 22.13 or newer. Run `npm run install:ci`, `node --test tests/*.test.mjs`, `npm run build`, and `npm run dev` for local work. For local D1 and sign-in details see README.md. Keep forwarded preview ports private and use synthetic deals. Application identity, store data, program keys and Queue pairing require separate staging and production verification.

## Resume here

Use draft PR #19 for consolidation. Standalone Queue Alert v8 is already imported under apps/queue-alert and passed 104 tests. The native source contains the original mountain asset at public/presentation/mountain-stage-r51025.webp. Verify that it renders in the customer window on the exact preview commit.

Issue #17 is the priority. The historical Cash fix is in 9e71690 on feature/independent-private-preview. Copilot reported recovery from a simulated queue stall in its Codespaces session on fix/issue-16-green-scene. Check that session or branch for its newest work before reimplementing. The work-PC stall remains unverified. Bring across only applicable changes. Test Paste and Choose file with the same fictional Cash fixture, including offered prices with a captured selected product total of $0. Check the customer menu, timeout recovery, and preservation of edits on retry. Report the exact commit and private preview link. Keep production gated on owner approval.

## Editable Manager and full-program verification

The original owner export is tracked in `recovery/owner-export/VINORYX_R5.10.30-rc.7_connected.html` (SHA-256 `9a2a09c1abb844476f2673585ece8480fa5b54d943b323948c580fcd6d0f83db`; 120 inline scripts compile). It is a connected historical build. Keep it outside public assets. The current native project includes the hosted application, original mountain asset, native OCR, UI adapters, D1 schemas and migrations, embedded Queue, and the standalone Queue project. Its encrypted Manager still needs authorized runtime material.

To run the existing historical harness, use a separate worktree of `fix/issue-16-green-scene`. From that worktree, place the exact export into its git-ignored recovery directory:

```sh
git fetch origin recovery/native-site-v50
mkdir -p .vinoryx-private-recovery
git show FETCH_HEAD:recovery/owner-export/VINORYX_R5.10.30-rc.7_connected.html > .vinoryx-private-recovery/VINORYX_R5.10.30-rc.7_connected.html
npm ci
npm run dev:private
```

Use the historical harness for Manager and browser workflow comparisons while recovering authorized native Manager access. Confirm the actual presentation and menu, Cash/Finance/Lease OCR, save/recall, admin/member access, and Queue separately. Use synthetic records and an isolated database. Track any missing native integration in draft PR #19 and keep the production deployment gated on owner review.

## November 23 private Cash review

PR #19 was mergeable against main 398a6f7 at inspection. Start from the receipt in docs/evidence/pr19-cash. A fictional 1720×1392 dashboard already yielded five offers and a selected total of zero at the prior checkpoint. The parser missed its explicit CASH TRANSACTION and DEAL NUMBER and the native form could reset the detected mode on redraw. The correction keeps the labeled ID, Cash Due and Cash Amount in the existing deal. A separately labeled original quote survives a manual offer edit and recall. Existing package estimates can remain under tax or price review.

The owner preview uses its frozen native controller with the same guarded correction composed before account personalization. The checkout’s protected precomposition R5.10.9 fixture and staging key were unavailable. The canonical historical 664/664 and focused 517/517 receipts remain separate. The current native suite passed 585/665 with 80 skipped, including tests gated on the protected source and external fixtures. Standalone Queue passed 104/104. The actual locally served owner Manager passed 12/12 images in sequence and 12/12 in fresh frames, 220/220 visible and 44/44 withheld in each series. Import ten took 4.1s and 2.5s respectively. The forced stall preserved state at 60.5s and the identical retry took 2.275s. The original intermittent v49 cause remains unknown. Physical Windows, locked iPhone, TV and full-shift capture remain outstanding.

To reproduce, prepare the native matrix loopback harness per its README using the composed owner controller. Run the two sequence modes and forced-stall runner. With Node/Playwright and Chromium available, run MATRIX_ORIGIN=http://127.0.0.1:4886 node tests/fixtures/cash-dashboard/replay.cjs. The PNG uses the historical issue 17 layout with five fictional offers and no selected charge. Review the independent browser evidence before changing the production release. Roll back code with git revert of the Cash review commit, leaving runtime accounts, pairings and saved deals intact. Owner Site version 9 remains the previous preview. Shared v48 stays live.
