# R5.10.15 — Maintenance, dealership identity and organized Manager

## Changes

Maintenance products can appear in the customer presentation again. The native
Slides checkbox is enabled for eligible maintenance and works independently of
Premium, Preferred and Value package choices. An explicit off choice, hidden
product or unresolved import remains respected. The original included Darwin
maintenance charge remains in the deal exactly once; selecting presentation or
package visibility does not add another charge.

Non-1Care maintenance uses the presentation's existing additional-product card
with its own saved term and description. It does not inherit 1Care's three visits
or unlimited mileage. 1Care remains separate at $249, 36 months, unlimited miles
and three LOF/rotation visits.

A centered, muted dealership-name line appears beneath the manufacturer emblem.
It uses the confirmed dealership for the current deal and updates with deal and
store changes. Unknown, conflicting or stale store identity produces no invented
dealership name. The existing emblem artwork is unchanged. The new Dealership
shortcut opens the existing store identity fields directly.

Manager Controls is organized for the user's 1720-pixel-wide daily window:

- Capture/import, Fit TV window, Launch presentation, Show menu and More fit in
  a compact action area beside the existing camera reservation.
- A sticky navigation row jumps to Products, Customer, Vehicle, Finance,
  Dealership and Reference, opening the existing sections when necessary.
- Product rows, section headers and payment controls use tighter spacing.
- The VSC quick editor remains the visible coverage editor; redundant native
  term and mileage rows are hidden only when that editor exists. All underlying
  controls and bindings remain available to the program.
- Product recovery moves into a disclosure showing the product count and price
  confirmation status. Original restore, price confirmation and undo actions
  remain intact.
- More stays a compact dropdown; nested manufacturer and photo tools fit its
  width without horizontal scrolling. Existing tools and settings are retained.

## Preservation

The protected presentation master is unchanged. Customer-window framing,
artwork, slide layout, animations, coverage graphs, footer and camera corner
remain intact. This release retains the prior VIN capture, unified vehicle,
customer personalization, product defaults, tax controls, save/recall, package,
SPP, import and Manager-first workflows. Production access and secrets are not
changed.

## Verification

- 158 focused regression checks passed with zero failures and zero skips using
  the actual native R5.10.9 presentation source. The checks cover the three new
  integrations and the controller, window, personalization, product defaults,
  learned mappings and hosted composition they interact with.
- After the final dropdown width adjustment, the 22 Manager and hosted
  composition checks passed again, with zero failures or skips.
- Browser QA used a 1720 by 1272 CSS-pixel Manager viewport matching the user's
  screenshot content area. Its scroll width remained 1720 pixels. The populated
  live header/payment area occupied about 320 pixels, with the camera reservation
  preserved and multiple product rows visible.
- The More dropdown's scroll width and client width both measured 246 pixels.
  The duplicate VSC term row was hidden while the working quick editor retained
  the sample 72-month, 100,000-mile values after save and recall.
- Section shortcuts exposed the requested fields with meeting space on and off.
- The customer window rendered a 1361.77 by 765.98 slide frame. Both welcome and
  coverage slides showed the confirmed sample dealership beneath the emblem and
  retained sample buyer/co-buyer names.
- Toggling maintenance off reduced the sample deck from 30 steps to 29 and
  removed its card, while the sample quoted payment stayed $785.90. Turning it
  back on restored the 60-month maintenance card independently of 1Care.
- `git diff --check` passed and `protected/program-r5109.sealed` is unchanged.

Screenshots in `docs/screenshots/R5.10.15-*.jpg` show synthetic demonstration
customers and dealership, not a live customer deal. The user's physical TV and
Zoom call were not connected to this verification.

## Using the update

Save an active deal, refresh Manager Controls and confirm R5.10.15. Use Slides on
the maintenance row to include it. If Store is not confirmed, use Dealership to
select or save the correct dealership name. Continue sharing only the separate
customer presentation window in Zoom.
