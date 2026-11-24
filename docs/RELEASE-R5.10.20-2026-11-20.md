# VINORYX R5.10.20 — personalized opening slide with presenter clearance

Release date: November 20, 2026 (America/Chicago).

## Opening slide

The first customer slide now uses live fields and the existing professional white,
navy and Group 1 red styling. It removes the repeated welcome/section numbering,
the Prepared for block, and the diagonal mark before Congratulations. The customer
name is bold at the top right, with only year, make and model below. The main vehicle
line can retain the selected trim. Christopher Craig and Your Virtual Finance &
Insurance Manager sit on the left, followed by the Live on Zoom cue and vehicle photo.
The original manufacturer emblem remains centered, with the confirmed dealership
under it. Group 1 occurrences in dealership names use the existing official logo,
including the red 1 and underline.

## Presenter clearance

The prior 555-by-311 slide screenshots put the presenter's head near 81% across and
52% down, and the left shoulder near 62% across at the slide bottom. This cover keeps
manager text within the left half and the photo within the left 51%. The lower right
45%, below 48% height, is reserved for the presenter. A temporary QA guide is shown
in the comparison screenshot; it is not part of the published presentation.

Browser measurements at a 1361.77-by-765.98 slide viewport put the manager name at
4.69–28.06% horizontally and 43.89–49.38% vertically. The photo spans 4–51% horizontally
and 57–92% vertically. Long customer names scale within their header column.

## Vehicle photos

Actual uploaded vehicle photographs are saved by exact VIN in the existing
account-scoped browser storage. Opening slides automatically select a matching
saved VIN photo. Another car with the same model cannot inherit it. Delayed uploads
are discarded if the deal, VIN, form or upload revision changes. The Vehicle photo
control is inside the unified Vehicle information card.

Existing manufacturer/model illustrations remain clearly labeled and use the native
catalog. There is no connected inventory-photo service: this release does not claim
to obtain an actual dealer photograph from VIN alone. When neither a saved VIN photo
nor a matching native model illustration exists, no incorrect image is shown.

## Verification

139 targeted tests passed (121 cover/photo/branding/customer/controller/window/tab
checks plus 18 hosted composition/access tests using the actual native source).
The browser verified launch into the customer window, camera clearance, live updates
to a long customer name, clean year/make/model header, retained manufacturer and
Group 1 dealership artwork, and navigation to the unchanged following slide.
The desktop screenshot confirmed the actual customer display after a tab-capture
artifact; no projection/reconciliation change was needed.

The protected master is unchanged. All later native, catalog and custom render
paths, product content, deal math, import flow, controller features and access policy
remain in place. Preview fixtures are excluded and removed before packaging.

Save the active deal, refresh Manager Controls and confirm R5.10.20, then relaunch
its customer presentation window.
