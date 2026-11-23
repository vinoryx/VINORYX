# R5.10.16 — Dealership lookup, used-car coverage and stable Manager scrolling

## Dealership identity and field-call lookup

The hosted app now loads the existing 145-store directory before the native
dealership identity module snapshots its lookup data. The directory contains
store identity and region information only. It does not depend on the optional
staff hub being present or open.

Screenshot import reuses the OCR result to resolve a dealership header to its
store number, canonical name and region before the native import identity
checks run. It supports wrapped header names, common brand abbreviations and
conservative unique OCR corrections. Ambiguous matches remain unresolved;
customer and product body text is not treated as a dealership header.

A direct Dealership search field in the controller header accepts store name,
number, region or combined terms. Results show all three together. Searching
does not change the deal until a result is selected. The current dealership name,
Store number and Region remain visible in the header, with the dealership name
also retained beneath the customer presentation's manufacturer emblem.

Existing unresolved deals can recover their dealership from a saved captured
header. Same-deal rescans preserve an explicit manual store selection; new-deal
captures replace it. Stale capture tokens cannot change the next deal.

## Used-vehicle coverage and the included JM&A warranty

Basic, Powertrain and High-tech factory coverage are checked separately against
the original terms, in-service date, transaction date and odometer. A known time
or mileage limit establishes expiry. Expired cards and timeline labels say
**Expired**. Missing or estimated inputs are not evidence of expiry, and an AS-IS
presentation choice does not erase known remaining factory coverage.

When all three ordinary factory tiers are demonstrably expired, the presentation
uses the automatic AS-IS/factory-expired introduction. It then shows the included
dealer warranty before Premium Wrap. The automatic presentation does not rewrite
the source paperwork's sale designation. An obsolete native review prompt is
suppressed only for this established automatic path; unrelated corrections,
unknown coverage, CPO and explicit manager overrides remain respected.

The user's dealer program defaults to **1 month / 1,000 additional miles** for an
identified used non-CPO vehicle. A captured agreement's terms take precedence.
The visible Vehicle controls offer 1/1,000, 2/2,000, 3/3,000 and custom terms,
plus inclusion and inspection/reconditioning overrides. Defaults and overrides
are scoped to the current deal and survive save/recall.

JM&A limited powertrain is always **included at no charge**. An actual imported
JM&A product is normalized to $0; no synthetic priced product is added. The menu
annotates its existing JM&A row or shows one included-warranty note. Other
product prices and package choices are unchanged.

The dedicated JM&A reveal uses the established overview frame. It shows the
included term, additional mileage, delivery start, whichever-limit-comes-first
condition and a separate dealer-coverage timeline. Inspection/reconditioning
copy leads into comparing available service contracts for broader coverage and
longer terms. It does not promise an unverified lowest price or contract
eligibility. The empty Premium Wrap heading appears only on its actual frames.

CPO selection sits beside AS-IS in Vehicle information. **CPO** in the section
navigation opens both the original certificate controls and the existing program
quick reference. A remaining factory balance does not itself mark a vehicle
manufacturer-certified. The manufacturer's program and actual enrollment remain
distinct from the dealer's included JM&A warranty.

## Manager layout and scrolling

The old layout could programmatically scroll an overflow-hidden outer document
when native controls called scrollIntoView. That clipped the top controls and
left an empty band below the deal area. Meeting mode now has one scrollable main
workspace, clipped outer containers and explicit section scrolling. Meeting Off
retains normal document scrolling. Native correction links, focus, draft values
and section disclosures are preserved.

The existing header is tighter, with Queue, Follow-ups and Admin sharing the
payment row at the user's wide window size. Store search results overlay the
workspace rather than increasing header height. The external meeting-window
reservation remains available. Native used-car redraws are reconciled back into
the unified Vehicle area so launching or controlling the customer presentation
cannot hide AS-IS/CPO again.

## Preservation

The protected presentation master and sealed asset are unchanged. Existing
artwork, menu, reveal progression, customer names, maintenance slides, lower-right
camera space, VIN capture and unified vehicle input remain. Product defaults,
tax overrides, learned product mappings, save/recall, SPP, import/undo and the
Manager-first separate customer-window workflow are retained. Production access
and secrets are unchanged.

## Verification

- **271 focused regressions passed**, with zero failures and zero skips, against
  the actual native R5.10.9 source. They cover dealership matching and same-deal
  preservation, used coverage and native QC, native late redraws, Manager/window
  behavior, composition/access separation, maintenance, personalization, product
  defaults and mappings, tax controls, unified vehicle fields and VIN recovery.
- The live browser review used a **1720 CSS-pixel-wide Manager workspace**.
  Its scroll width also measured 1720. The outer document stayed at scrollTop 0
  and the header at top 8 while the main deal area scrolled. Bottom-to-top,
  Vehicle/CPO/Finance jumps, a native VIN correction link and Meeting Off/on
  were exercised. The main workspace ended at the viewport bottom without the
  former blank band.
- Search by 125 selected Sterling McCall Chevrolet and McCall together; a
  NorthEast search returned 21 current directory entries and selecting 327
  loaded Ira Ford Auburn and North East. The corrected search input used about
  299 CSS pixels instead of the inherited 95-pixel width.
- The partial-expiry Jeep example (2022-07-11 in service, 2026-11-19 transaction,
  45,009 miles) showed Basic/High-tech Expired and approximately eight months /
  14,991 miles of Powertrain remaining. At 65,001 miles the three tiers were
  expired and the sequence became AS-IS introduction, included JM&A, Premium Wrap.
- The 2/2,000 and 3/3,000 presets updated the current deal. The 3/3,000 choice
  survived save, reload and recall. The sample payment remained **$785.90** when
  the included warranty term changed, and the customer menu contained one
  no-charge warranty note. The proof images use the restored 1/1,000 default.
- CPO appeared beside AS-IS and the CPO navigation shortcut opened both the
  original controls and the quick reference. Launching the customer window,
  changing reveals and saving the deal preserved the same visible AS-IS/CPO
  nodes in the unified Vehicle area.
- The customer slide frame measured **1361.77 by 765.98 pixels**, preserving its
  16:9 geometry, dealership name, customer names and lower-right camera space.
  Existing 1Care and maintenance presentation steps remained in the sequence.
- `git diff --check` passed. `protected/program-r5109.sealed` is unchanged.

Screenshots: `docs/screenshots/R5.10.16-manager.jpg`,
`R5.10.16-store-search.jpg`, `R5.10.16-factory-expired.jpg` and
`R5.10.16-limited-warranty.jpg`.

The tests and browser review use synthetic customers and test deals. The user's
physical TV and Zoom call are not connected to this verification.

## Reference boundary

The 1/1,000 default is the user's dealer-program instruction, not a claim that
every JM&A agreement has that term. Actual agreement terms remain editable.
Manufacturer certification follows the selected enrolled program; see the
[Jeep CPO program](https://www.jeep.com/certified-pre-owned.html) and
[JM&A CPO program overview](https://www.jmagroup.com/finance-and-insurance/products/certified-pre-owned-programs).
The factory-expired introduction does not replace the actual sale paperwork or
[used-car warranty disclosures](https://www.ftc.gov/legal-library/browse/rules/used-car-rule).

## Using the update

Save an active deal, refresh Manager Controls and confirm **R5.10.16**. Close an
older customer window and use Launch presentation to reopen the updated one.
Continue sharing only that separate customer window in Zoom. Search directly in
Dealership for a field call, use Vehicle for AS-IS/CPO and included JM&A terms,
or use CPO to open the certificate controls and quick reference together.
