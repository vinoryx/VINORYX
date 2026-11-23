# VINORYX native source handoff

This development snapshot is based on Site v50, native commit `6ec35ec42862944f5119408223859067a8f4cb9d`. The latest confirmed production source is Site v48, `63a2dad884d00bd0ca07aea0c12a11f7211864e4`. Reconcile the snapshot against active GitHub development before merging or publishing.

The private contact roster stays outside Git. Import it using the authorized owner UI or configure `PRIVATE_CONTACT_SEED` as a runtime secret. The source snapshot omits the roster-dependent test and retains synthetic contact coverage. Existing production data and secrets are managed separately.

Use Node 22.13 or newer. Run `npm run install:ci`, `node --test tests/*.test.mjs`, `npm run build`, and `npm run dev` for local work. For local D1 and sign-in details see README.md. Keep forwarded preview ports private and use synthetic deals. Application identity, store data, program keys and Queue pairing require separate staging and production verification.

## Resume here

Use draft PR #19 for consolidation. Standalone Queue Alert v8 is already imported under apps/queue-alert and passed 104 tests. The native source contains the original mountain asset at public/presentation/mountain-stage-r51025.webp. Verify that it renders in the customer window on the exact preview commit.

Issue #17 is the priority. The historical Cash fix is in 9e71690 on feature/independent-private-preview. Copilot reported recovery from a simulated queue stall in its Codespaces session on fix/issue-16-green-scene. Check that session or branch for its newest work before reimplementing. The work-PC stall remains unverified. Bring across only applicable changes. Test Paste and Choose file with the same fictional Cash fixture, including offered prices with a captured selected product total of $0. Check the customer menu, timeout recovery, and preservation of edits on retry. Report the exact commit and private preview link. Keep production gated on owner approval.
