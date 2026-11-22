# Feature preservation: observed historical baseline

2026-11-22. No application code was changed. Passing a narrow control test does
not establish end-to-end feature correctness or v49 equivalence.

| Feature | Baseline evidence | Touched application code | Post-change evidence |
|---|---|---|---|
| Queue | Embedded R5 Queue build `963010d8e59436d0` | None | PASS synthetic crop, three changes, compact, acknowledgement, restore and stop in one browser frame; phone and real capture UNTESTED. |
| Darwin OCR | Import controls render; OCR library is externally loaded and absent offline | None | PASS missing-engine error retains fictional name/payment; recognition, repeated imports and cross-deal isolation BLOCKED. |
| Product mapping and package selection | Three package controls present | None | PASS one VSC checkbox toggle; full mappings, catalog and prices UNTESTED. |
| Finance, taxes and SPP | Base payment and tax rate controls accept input | None | Calculations and source quote reconciliation UNTESTED. |
| Group 1 and Zoom | Customer window opens and synchronizes a fictional name | None | PASS same checks; slides, arrows, timing, layout and real Zoom UNTESTED. |
| Save/recall | Fictional save reached local storage | None | FAIL/TODO: edited name did not restore in offline test. Backend and production behavior UNTESTED. |
| Signing, website, admin and mobile | Historical preview is incomplete | None | UNTESTED; concept tabs are illustrative only. |

See `HISTORICAL_PREVIEW.md` and the browser tests for exact coverage.
