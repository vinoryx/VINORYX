# VINORYX native source handoff

This development snapshot is based on Site v50, native commit `6ec35ec42862944f5119408223859067a8f4cb9d`. The latest confirmed production source is Site v48, `63a2dad884d00bd0ca07aea0c12a11f7211864e4`. Reconcile the snapshot against active GitHub development before merging or publishing.

The private contact roster stays outside Git. Import it using the authorized owner UI or configure `PRIVATE_CONTACT_SEED` as a runtime secret. The source snapshot omits the roster-dependent test and retains synthetic contact coverage. Existing production data and secrets are managed separately.

Use Node 22.13 or newer. Run `npm run install:ci`, `node --test tests/*.test.mjs`, `npm run build`, and `npm run dev` for local work. For local D1 and sign-in details see README.md. Keep forwarded preview ports private and use synthetic deals. Application identity, store data, program keys and Queue pairing require separate staging and production verification.
