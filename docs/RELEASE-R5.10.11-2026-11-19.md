# VINORYX R5.10.11

Website update for the existing VINORYX application. This adds one shared vehicle editor, more reliable purchased-VIN capture, configured product defaults, and reviewed state product-tax rules to the retained R5.10.9 engine and R5.10.10 Manager-tab workflow.

## Product settings

| Product | Behavior |
| --- | --- |
| ResistAll | 60 months unless a captured contract term or manual term specifies otherwise |
| Dent & Ding | 60 months unless a captured contract term or manual term specifies otherwise |
| Road Hazard / Tire & Wheel | 60 months unless a captured contract term or manual term specifies otherwise |
| GAP | Follows the current finance term, including subsequent edits; no stale term when cleared |
| 1Care | $249, 36 months, unlimited miles, three lube/oil/filter and tire-rotation visits |

The existing offer record supplies Manager, menu and presentation values. The configured 1Care offer preserves package decisions, exclusions and original screenshot evidence. The untouched default offer does not make an empty deal appear occupied. Generic Maintenance is not renamed or repriced. Presentation output capitalizes **Virtual Finance & Insurance Manager** while preserving its existing layout.

## One vehicle record

Manager exposes one editable vehicle section: VIN, year, make, model, miles, in-service date and transaction date. New/Used and AS-IS keep their original handlers. Edits save through the existing deal-session/manual-override system and feed the existing form, captured facts, menu, presentation, warranty calculations and saved deal.

VIN extraction reuses OCR outputs already generated. It recognizes wider label/value gaps, split VIN characters, punctuated labels, a dropped label inside an explicit purchased panel, and purchased-VIN evidence from secondary layouts. Trade-in VINs and conflicting purchased-VIN readings are excluded rather than guessed. Import-token and deal-epoch checks prevent delayed reads from changing a new deal. The existing VIN lookup remains asynchronous; in-service dates are never invented from the VIN.

## State product tax

The bundled corpus represents all 50 states and DC across seven categories. Official guidance was reviewed November 19, 2026: 68 source entries across 49 jurisdictions; 205 definite category rules in 37 states; 88 conditional and 64 unverified category rules. DC and Wyoming remain unverified. Counts describe category coverage, not complete state-wide automation for every product.

Rules cover optional, separately priced consumer dealer products on cash/finance purchases where applicable. Lease cases, ambiguous contract types, partial taxable bases and unsupported categories remain marked for review. Unknown tax treatment is never converted into a claimed exemption. Customer payments with unresolved positive-price product tax are labelled as estimates requiring tax review.

Automatic selections populate the existing Taxable boxes. Manual choices survive same-deal captures, save/recall and undo, and remain scoped to the offer and state. **Use state rule** restores automatic selection. Separate same-name offers do not share a manual override. Conflicting buyer/store states require an explicit jurisdiction choice in the existing State field. State changes do not carry a previous local tax rate forward.

The corpus determines taxability; it does not supply a local tax rate, continuously scrape government guidance, calculate every special vehicle excise tax, or decide a contract-specific exemption. The existing approved total product rate and Darwin-base tax credit remain separate. Sources and review dates are available in Product tax settings.

## Verification

- Focused tests cover product defaults and overrides, the actual embedded empty-deal guard, VIN geometry and alternate reads, trade exclusion, delayed OCR, shared-field updates, tax state differences, offer-scoped manual choices, tax provenance after reconciliation, unknown-tax estimates, account isolation, access gates and Manager lifecycle.
- Full R5.10.9 source composition was checked and every executable inline script compiled.
- Cloud Chrome imported a generated 1800×1080 synthetic Darwin-style screenshot. It captured `1HGCM82633A004352`, 2003 Honda Accord and 42,000 miles, then displayed the same vehicle and manufacturer emblem in the customer menu.
- A repeated import retained the VIN, manually entered dates, a 48-month Dent & Ding override, a 72-month finance/GAP term and a manual ResistAll tax choice. The test then restored the 60-month term for the preview.
- Switching KS to TX changed supported product taxboxes, marked ambiguous appearance treatment for review and labelled the quote as an estimate. Returning to KS restored the state-specific override. Restoring automatic selection and entering a synthetic test rate updated the native tax calculation.
- An 18-step presentation launched with the manufacturer emblem and capitalized manager role. No work-PC or live Zoom test was performed.

The first screenshot in a fresh Chrome session exposed a background popup attempt in the previous opener. Background OCR completion now avoids repeated popup-blocked alerts; the existing Open Manager Controls button remains available. A direct click still opens a tab, and an existing Manager stays connected during imports.

## Release and preservation

Save/export the active deal before refreshing. Close the old Manager, refresh the main website, reopen Manager and confirm R5.10.11. Keep the main tab open. Existing Site audience, owner/member access, account-isolated storage, presentation design, manufacturer logos and menu layout remain in place. Prior standalone HTML/ZIP downloads remain R5.10.9; this release updates the website.
