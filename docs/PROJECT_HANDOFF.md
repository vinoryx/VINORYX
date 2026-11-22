# VINORYX | Product Context and Non-Regressions (November 22, 2026)

## Mission

VINORYX is the owner's existing Virtual Finance & Insurance web application. Intended workflow: **one accurate deal, less repetitive work, polished and readable customer presentation, reliable monitoring and member administration.** The owner works with Darwin and needs ordinary browser use on managed PCs without new installations. Develop on a PERSONAL PC; preserve the work computer's policies. This workspace is a HANDOFF, not a verified copy of the entire deployed system.

## What must keep working

1. **Input and OCR.** Screenshot from Darwin by Ctrl+V, a genuine image-capable left-click Paste, or file upload. Support different capture scales (1920x1080, 3440x1440, 1140-high), browser zoom, off-center app, cropped tables, JPEG, blur. Match fields by sections/headings and relative geometry rather than fixed pixels. Multi-screenshot merge, dedupe, learned product aliases, user corrections and Undo Import. Don't overwrite verified values or apply stale imports after deal switch.
2. **Deal and finance.** Cash/finance/lease classification, base and total quoted payments, APR, term, lender, amount financed, down payment, per-state tax, product taxability, SPP **separate** from financed payment, and weekly/biweekly/monthly. Preserve captured source values distinctly from estimates; never silently repair discrepancies.
3. **Canonical products.** VSC/ESC/Premium Wrap, ResistAll/Combo and windshield terms, Tire & Wheel, Dent & Ding, Key & Remote, Maintenance/1Care, GAP, Limited Warranty and existing custom paths. Keep identity stable across aliases; VSC first, no duplicates; positive-price auto-inclusion, $0 price manual inclusion, missing price not equal free; correct deductibles, mileage and terms. An OCR-missed or no-VIN product remains selectable.
4. **Factory coverage and vehicle.** VIN/vehicle edit, new/used/CPO/AS-IS, factory/basic/high-tech/powertrain, remaining versus full VSC limits, deductible and unlimited-mileage handling, dynamic dealer name and logos. Store-number, name, region association and owner-corrected examples must not regress.
5. **Manager Controls.** Deal Structure above Vehicle Info; Ready for Next Deal in Go To; top Light/Dark switch; one **vertical** product lane; compact accessible controls; saved deal recall; independent customer screen sync; presentation launch with truthful incomplete-data feedback.
6. **Customer presentation.** Bright Group 1 identity and red underline, opening "Congratulations!", established wording, sequence, coverage graphs and correctly paired arrow rollouts; camera-safe bottom right; vehicle photo blends with mountain background and representative/fallback labels are truthful; three Premium/Preferred/Value packages each have ONE vertical product lane, correct inclusions and aligned payment areas. Preserve approved product explanations, material exclusions and full terms.
7. **Queue Alert.** Monitor a user-selected onscreen region continuously until deliberate Pause/Stop. Minimize panel without destroying watcher. Detect distinct local changes even after previous notification was acknowledged, with bounded worker/callback life. Separate capture/detection from PC sound, phone transport and any truly supported external action. Show real capture health (Watching / Reconnecting / Lost). Respect browser capture/sleep limitations, don't use forbidden work-PC tricks. Preserve phone pairing and avoid invented locked-phone delivery claims.
8. **Private team directory.** Existing VFI/Doc Pro contact book with stable IDs, stores/regions, supported Zoom routes, manual corrections and conflict review. Employee contacts PRIVATE to authorized team, no public bundles. Search/highlight must never place a call.
9. **Owner/admin and release.** Existing owner and invited users, seven-day invitation default where previously configured, owner-only access management, revocation and auditable events. Ten latest versions in the app selector do not replace full Git history. Preserve later valid records if rolling code back. Billing remains disabled until authorized.
10. **Website.** One VINORYX identity and site, useful truthful fictional-data product tour (Prepare / Present / Compare), readable CTA and member sign-in, avoid fake testimonials or performance claims. Preserve current working address; `vinoryx.com` is an intended future hostname, not yet verified active or purchased.

## Design direction

Staff-facing palette: near-black #05080D, graphite #171C23, silver-white #F4F7FA, brushed silver #CED7DF, electric blue #087BFF and cyan #28D8FF, with restrained red #E31924. Use satin stainless, brushed titanium, subtle carbon texture, crisp type and precise illumination, not a neon outline on every box. Customer Group 1 presentation stays bright/red/white and easily readable on TV.

## Accepted financial regression fixture (fictional)

- Base payment $620.71; total payment $701.93; quoted difference $81.22.
- Product total $2,427.61 = GAP $927.61 + Tire & Wheel $1,500.00.
- Printed product monthly amounts $31.03 + $50.18 = $81.21. Preserve printed source values; flag the 1-cent difference instead of rewriting data.

## Known unresolved issue, not verified solved

An existing 14,866,915-byte 3440x1440 PNG recognized 22/22 fields when isolated, but the tenth import reportedly stalled during a 12-case run in an open Manager. Reproduce and instrument image decode, OCR workers, memory and session transitions. A single-pass fixture is not proof of repeat-import reliability.

## Owner-approved work to find, not recreate speculatively

Historical work through v47/v48, Group 1 presentation, paired arrow reveals, one-lane controller, $149 1Care cap, store mappings, photos, invited pilot users, phone pairing, version selector. Recover actual implementation/commits before treating them as complete. **Latest explicit direction** retires unrelated desktop/music transport controls; keep Queue Alert audible. If live software differs, record the discrepancy for owner review rather than deleting unrelated code sight unseen.

## Boundaries

- No publishing private client or staff information to source control or AI providers.
- No real coworker calling/testing without authorized test destination.
- No silent subscription, domain registration, API provider, CRM write, auth rewrite or hosting migration.
- No code claims without evidence from the actual source and exact tested build.
- No visual improvement may change contract meaning or prices.

Original detailed owner brief is in local `private_inbox/OWNER_CONSOLIDATED_BRIEF_2026-11-22.txt` and remains ignored by Git until privacy-reviewed. This summary is designed to persist safely in the versioned repository.
