# R5.10.3 — customer menu terms

Private owner candidate, November 18, 2026. Built from the exact saved R5.10.2 HTML; older releases remain preserved.

## Changes

The Premium, Preferred, and Value payment cards now show the existing financing or lease term in months. A missing, invalid, or term-specific verification hold shows “To be confirmed.” Cash and unclassified deals do not show a vehicle financing term. An existing separate SPP payment row receives its own SPP term, so the loan term and payment-plan term remain distinct.

The browser check also found that a brand-new blank deal could discard its first manually entered term before the customer menu initialized the existing structure. The new module calls the existing initializer before the existing term setter only when that property is absent. It preserves the validation safeguards and calculation functions.

The hosted response adds the same common menu module after decrypting the protected program, for both the owner and approved members. The owner-only Queue Alert integration and existing authorization checks remain in place. No full program or customer records are made public.

## Verification

- 13 focused term checks pass, including a regression using the actual existing initializer, setter and validation wrapper for first-entry 72 months, then 60 months, and rejection of zero.
- 30 real-SQLite access tests pass against the current unchanged membership and invitation modules.
- All 76 executable inline scripts in the desktop HTML parse.
- Browser QA on the final candidate confirms the first blank-deal 72-month entry survives Show menu, all three cards update to 60 months on edit, and all financing-term labels disappear for Cash. The inspected layout fits the three cards and footer.
- The preview-only workaround escapes two literal closing-body strings to prevent the development server from inserting live-reload code inside legacy template literals. The downloadable HTML is unchanged by that workaround.

Only two version markers and the appended menu module differ from R5.10.2. Removing them reconstructs the source byte-for-byte. The original presentation slides, capture engine, payment engine, Group 1 customer branding, Deal Coach and Queue Alert remain preserved.

## Soft-launch status

The two-person beta still needs actual membership links to be created through an authenticated owner session. The first test address was supplied by the owner; the second tester's ChatGPT sign-in address still needs confirmation. No invitations or messages have been sent and no Site viewer access has been added in this release. Billing remains off. The Current Build page records publication and any later access changes.

The owner desktop HTML includes internal staff references and stays private. Physical Windows/Zoom/iPhone tests and real invited-member enrollment remain pending.
