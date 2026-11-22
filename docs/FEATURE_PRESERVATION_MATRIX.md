# Feature preservation: observed historical baseline

2026-11-22. Changes apply only to the generated historical candidate, not the
original export. Narrow checks do not establish end-to-end correctness or v49
equivalence.

| Feature | Baseline evidence | Touched application code | Post-change evidence |
|---|---|---|---|
| Queue | Embedded R5 Queue build `963010d8e59436d0` | Candidate retries a failed sample read | PASS synthetic crop, compact, acknowledgement, restore and transient read retry; phone and real capture UNTESTED. |
| Darwin OCR | Import controls render; OCR library is externally loaded and absent offline | None | PASS missing-engine error retains fictional name/payment and three synthetic dimensions prepare; recognition, repeated imports and cross-deal isolation BLOCKED. |
| Product mapping and package selection | Three package controls present | Manager-only visual styling | PASS VSC and GAP selection in recall and one-lane layout at three widths; full mappings, catalog and prices UNTESTED. |
| Finance, taxes and SPP | Base payment and tax rate controls accept input | None | Calculations and source quote reconciliation UNTESTED. |
| Group 1 and Zoom | Customer window opens and synchronizes a fictional name | None | PASS same checks; slides, arrows, timing, layout and real Zoom UNTESTED. |
| Save/recall | Fictional save reached local storage | None | PASS latest active-deal autosave and switching-deal recall of customer, vehicle, finance and selections. Backend and production behavior UNTESTED. |
| Signing, website, admin and mobile | Historical preview is incomplete | None | UNTESTED; concept tabs are illustrative only. |

See `HISTORICAL_PREVIEW.md` and the browser tests for exact coverage.
