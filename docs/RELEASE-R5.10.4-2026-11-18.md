# R5.10.4 — Private beta, precise deal details and Manager workspace

November 18, 2026. Builds on the preserved R5.10.3 browser application.

## Requested behavior

Use the vehicle VIN for presentation identity and cross-check imported vehicle details. Keep manual corrections fast and persistent. Expose quick Wrap, years and mileage edits for the presented VSC, with a clear distinction between additional coverage and total contract limits. VIN lookup must not copy sample customer, mileage, date or finance values into a blank deal.

Resolve store ID, dealership and region from the current deal and the exact dealership directory. Make the built-in store directory searchable on a fresh workspace, before any VIN lookup or screenshot import. Unknown or conflicting regions require confirmation. Put the dealership under the OEM emblem on the presentation and matching white menu header.

Provide an explicit Restore to menu + presentation action after a valid selling price is verified. Restore the same product through the existing package and slide setters, retaining its terms and source identity, with Undo.

For a used vehicle with confirmed no remaining manufacturer coverage and a confirmed eligible agreement, present the configured JM&A limited powertrain benefit: 1 month / 1,000 additional miles from delivery, whichever occurs first. Basic and High-tech categories are labeled AS-IS. This limited warranty is separate from optional VSC packages. CPO and confirmed remaining OEM coverage take precedence. The UI does not determine contractual eligibility or replace the Buyers Guide or agreement.

Add an always-visible Manager toolbar for Queue Alert, Follow-ups and owner invitation management. The Queue implementation is embedded from the existing Queue Alert version 4 source, with account-scoped settings, explicit screen selection and stop/close behavior. Its detection and notification engines remain intact. Follow-ups are stored for the signed-in account in this browser; Add to calendar exports a private ICS event for the user to import into their calendar.

Refresh the private homepage with white and carbon details and interactive, fictional Manager/menu/VIN/VSC snippets. No real customer information appears in the tour.

The authorized hosted response appends owner-only embedded Queue code plus five shared feature modules after the existing authorization, decryption and menu-term integration. Members never receive the owner Queue script or owner invitation controls. The portable owner build includes all six additions. The original capture, presentation, calculation and asset sources remain preserved.

## Verification

The release verification artifact records focused regression checks and browser outcomes for the final candidate. The portable build preserves every R5.10.3 source byte after reversing only the two version markers and six appended scripts: 76 original executable inline scripts become 82. The hosted helper output and portable additions are checked for exact equality and idempotency. Queue third-party notices are retained.

Security validation uses real SQLite for invite and membership transitions, plus invitation-fragment browser-script tests and beta-policy tests. UI validation uses a fictional deal and a public NHTSA example VIN. The Queue rehearsal runs locally without phone delivery. Physical Zoom capture and a locked-phone notification still require testing on the user's workstation; exported calendar reminders require import into a calendar app.

The release gate passed 226 focused checks: 122 feature checks, 55 access/invitation/beta checks and 49 original Queue checks. Browser observations confirmed the fresh-page Store 125 lookup, current-deal store propagation, blank-field VIN bootstrap, manual model override, VSC terms independent from finance term, product restore, matching customer headers, positive limited-powertrain benefit, Queue rehearsal and stop/unload, reminder UTC export and undo, two invitation cards, and desktop/mobile homepage layout.

## Soft launch

Christopher remains the only owner/admin. The user confirmed these two Group 1 work addresses:

- Kareem / Mowafak Kusez — mkusez@group1auto.com
- Jake Denver — jdenver@group1auto.com

The native Site audience is custom/private with exactly these two external viewers and no editors or groups. Kareem's earlier Gmail grant was removed. The server-side BETA_TESTERS runtime setting limits invitation creation, activation, membership approval and program access to these two addresses. Invalid configured JSON fails closed; the setting must remain present during this beta because an omitted setting retains the general future owner-managed membership model.

The owner invitation page contains one named card per tester. The owner creates and copies each actual one-use link; recipients must authenticate with the matching work email. Activation atomically grants membership and deletes the token, unused links expire in seven days, and creating a replacement invalidates the older unused link. Native Site viewer permission alone does not activate app membership. No app membership links were created during implementation; the live invitation and membership tables were empty when the Group 1 access grants were applied. Billing remains disabled.
