# VINORYX regression matrix: preserve existing behavior

Status definitions: **PASS** = test executed against the identified build;
**FAIL** = reproduced; **BLOCKED** = missing access/dependency; **UNTESTED** =
not established. The exact v49 source and dependencies are not present, so
v49 behavior is **BLOCKED** throughout. The R5.10.30-rc.7 candidate is an
incomplete historical reference only. Its local synthetic passes do not
establish v49 parity, real Darwin accuracy, or a deployable app.

The owner described a Manager screenshot with review-required cards and
payment/product validation banners. The attachment was not available to this
session, so its contents, exact wording and source build could not be inspected
or independently reproduced. The rows below cover those reported areas; they
are not a claim that every element of the unseen screenshot has been inventoried.

## Prioritized delivery checklist

The owner authorized building forward from reviewed available source without
waiting for Site v49. The local historical export is incomplete and contains
unreviewed private information; it is not safe to publish or treat as verified
parity. **Working** below means only the specifically stated local test, not
production. Use fictional data such as `TEST-A`, `TEST-B`, and the amounts in
the reproduction table; never use real deals for acceptance.

| Priority | Component | Status / next evidence required |
|---|---|---|
| 0 | Server-side sign-in and deal privacy | **BLOCKED**: no tracked identity provider, sessions, authorization API or database. Choose an authorized provider, verify server-side denial by default and separate synthetic staging data; never rely on hidden UI. |
| 0 | Owner Admin Hub and invitations | **BLOCKED**: no authoritative roles or membership backend. Provision the owner through the provider's secure console, then test owner-only invitation, approval, suspension and member isolation; do not modify live accounts. |
| 0 | Safe website and deployment | **BLOCKED**: no privacy-reviewed tracked website or application build, Vercel CLI or project link. Independently verify preview protection, public routes and absence of private data before publishing; do not deploy the historical export. |
| 1 | Manager and manual deal entry | **WORKING locally, limited**: fictional manual entry, product selection and presentation launch passed in the historical candidate; broader native and hosted behavior **UNTESTED**. |
| 1 | Darwin OCR and failure recovery | **WORKING locally, limited**: earlier synthetic OCR passed; an unavailable OCR engine preserves the current fictional deal. Real Darwin accuracy, hardware clipboard, original stall and hosted assets **BLOCKED/UNTESTED**. |
| 1 | Finance and products | **UNTESTED for release**: synthetic quote and Sell Price safeguards are not full finance, tax, SPP, coverage or product certification. Preserve captured values and review the penny discrepancy described below. |
| 1 | Customer presentation and controls | **WORKING locally, limited**: fictional launch and next control passed; tested warnings were staff-only. Other slides, physical layouts, approved assets and all error paths remain **UNTESTED/BLOCKED**. |
| 1 | Save, recall and deal switching | **WORKING locally, limited**: fictional browser-local save/recall, warning retention and deal switching passed. Server persistence, cross-account isolation and durable restore are **BLOCKED**. |
| 2 | Queue Alert | **UNTESTED for release**: prior browser simulations passed; capture permissions, physical devices, PC/phone delivery and background continuity remain unverified. |
| 2 | Security and backup | **BLOCKED**: no server-side access controls or protected synthetic database to test. Configured-pattern preflight is not a security audit; separately test backup restoration and access revocation before real data. |

## Reproduction and outstanding verification

Use only a private local historical preview and fictional data. For native v49
repeat these steps only after the authorized source and dependencies are
recovered. Never enter real customer, staff, store or payment information.

| Area | Status and evidence | Fictional reproduction / required result |
|---|---|---|
| Screenshot review cards: customer, vehicle | **BLOCKED v49**; historical candidate review state checked locally | Import a generated buyer `Fictional Customer`, 2026 Ram 1500 and VIN `1HGCM82633A004352`; inspect cards, edit buyer/VIN, and verify edits do not themselves claim identity verification. |
| Screenshot review cards: finance, products, store, provenance | **BLOCKED v49**; historical candidate review and missing states checked locally | Import the fictional quote below; review capture source and each card, then select a fictional directory entry `TEST-STORE`. Matching a directory alone must not certify that it is the deal's store. |
| Payment validation / quote discrepancy banners | **BLOCKED v49**; historical candidate synthetic discrepancy checked | Use base $620.71, quoted total $701.93, row monthlies $31.03 and $50.18: $81.22 vs $81.21 remains a $0.01 review item. Open and close details; do not change captured values or mark unresolved data as passed. |
| Payment Options isolation | **BLOCKED v49**; historical synthetic OCR exercised | Import an image labeled Payment Options with an alternative $999.99; confirm it is not accepted as the active quote and staff can find the warning. |
| Product total, price and inclusion banners | **BLOCKED v49**; historical synthetic checks only | Use GAP $927.61, Tire & Wheel $1,500.00 and displayed product total $2,427.61. Check Sell Price vs Daily, unknown vs $0, and separately verify selection; a displayed total or package checkbox is not proof of purchase. |
| Staff review details / controller | **BLOCKED v49**; historical candidate headless Chromium checked | With the above unresolved cases, open and close review details; use the controller's next/menu actions while a separate customer window is open. Staff status must remain actionable and controls must accept clicks. |
| Customer presentation separation | **BLOCKED v49**; historical candidate headless Chromium checked | Launch with `Fictional Customer`, inspect slides and menu, and induce a fictional internal standby failure. Customer view must not reveal diagnostics or exception text; staff must see an actionable failure. Payment estimate/review qualifications must remain visible. |
| Darwin import and provenance | **BLOCKED v49 / real fixtures**; historical generic OCR tested on constructed images | Upload a generated Darwin-style image, use left-click clipboard and Ctrl+V, merge same-deal captures, edit, undo, switch deals during import, and verify captured vs manual provenance. Repeat on actual supported devices only with authorized fictional fixtures. |
| Issue #17 Cash dashboard | **PASS fictional historical candidate only** | The 1720x1392 fictional paste-control fixture retains explicit Cash, deal `C-TEST-208`, $28,450 captured cash, $27,500 selling price and $899 product total. The customer window shows only selected ResistAll at $899 in each lane, not finance monthlies or an OTD quote. A manual cash correction survives a same-deal continuation; an unchanged repeated unrated row remains subject to the existing ambiguous-offer guard. Real Darwin accuracy and physical clipboard are **UNTESTED**. |
| Original tenth-import stall | **BLOCKED**; original 14,866,915-byte image unavailable | With an authorized fictional equivalent or approved original fixture, repeat the reported 12-image sequence and inspect the tenth import, worker recovery and memory. Synthetic repeated imports do not reproduce the original issue. |
| Queue Alert | **UNTESTED physical / BLOCKED v49**; historical synthetic browser stream checked | Start once, apply three distinct changes to a fictional selected area, acknowledge and minimize/restore; test real screen capture, loss, background operation, separate PC sound and phone output independently. |
| Finance, tax, SPP and cash/lease | **BLOCKED v49; UNTESTED complete calculation** | Enter fictional finance, cash and lease scenarios; compare quoted vs estimated amounts, state tax, tax already included and separate SPP with approved reference calculations without silently adjusting a cent. |
| Product catalog, mappings and lanes | **BLOCKED v49; UNTESTED full catalog** | Without VIN/OCR, add fictional offers, check VSC/ESC identity and deduplication, and verify one Manager lane and one lane per Premium/Preferred/Value at desktop sizes. |
| Warranty, CPO, AS-IS and coverage | **BLOCKED v49; UNTESTED full terms** | For fictional new, used, CPO and AS-IS vehicles, verify authoritative VIN-specific coverage, exclusions, deductibles, term/mileage and paired arrows. Historical Ram defaults explicitly require staff verification. |
| Customer deck, assets and layout | **BLOCKED**; historical mountain asset absent | Inspect approved Group 1 logos, mountain/vehicle artwork, timeline, reveal order and camera-safe area at 1920x1080 and 1366x768; physical TV and Zoom require device checks. |
| Reported green-blurred customer background | **UNREPRODUCED / cause unconfirmed**; historical before image was white/silver, not green | Open a fictional 2023 Toyota Camry welcome slide in the historical candidate. The original scenic image is missing; that fact alone does not establish a cause for the reported green blur. Repeat on the actual affected build and display with an owner-supplied fictional fixture. |
| Historical customer scenic fallback | **PASS, isolated opt-in proposal only**; **BLOCKED owner visual approval / v49** | The default candidate retains the original artwork references. Compare the fictional before/after welcome screenshots for the separately opted-in silver mountains, white/satin gradients and red accents; verify other slides, reveal animations and the bottom-right camera-safe area before approval. |
| VIN validation and model mismatch | **PASS mocked historical paths; BLOCKED live decoding / v49** | Feed captured 2003 Honda Civic with fictional-format VIN `1HGCM82633A004352`, mock a 2003 Honda Accord response and check Manager mismatch plus form, facts and customer view. A changed check digit must be rejected before lookup or applying raw captured details. No VIN is sent externally by these tests. |
| VIN failure, manual correction and deal switch | **PASS mocked historical paths; BLOCKED live decoding / v49** | Make the mock decoder fail; retain the captured Civic and show staff that lookup is unconfirmed. Delay a response, start a new deal and decode another fictional VIN; the old result must not alter it. Save `Civic Coupe` while a decode is pending and verify the manual value survives. |
| Vehicle photo and overrides | **PASS local fallback / exact-model override; BLOCKED authorized automatic imagery** | Use fictional 2023 Toyota Camry with no image and check the neutral unavailable label; add a generated local PNG, then change model to Corolla and verify the Camry image is not reused. A broken image must return to the fallback. The historical `/app/vehicle-media` backend, image license and privacy authorization are unavailable; do not send VINs or assume embedded images are licensed. |
| Store, save/recall and isolation | **BLOCKED backend / v49**; historical browser-local save/recall checked | Save fictional deals `TEST-A` and `TEST-B` at different fictional stores, switch and recall; verify no cross-deal data leak and test server persistence and restore only in a separate synthetic-data environment. |
| Membership, admin and invitations | **BLOCKED**; authoritative identity/backend contracts missing | With fictional accounts, verify owner-only settings, invitation, suspension and member isolation server-side; UI-only checks do not prove authorization. |
| Website, mobile and signing | **BLOCKED / UNTESTED**; native modules and integrations absent | Check interactive tour, sign-in, customer mobile presentation and signing handoff using fictional data and authorized nonproduction services. |
| Backup and restoration | **BLOCKED live-data restoration** | Restore source to a new temporary location and compare hashes; separately verify protected synthetic database backup/restore without modifying live data. |
| Deployment and access | **BLOCKED**; no verified functional protected preview | Build from a clean authorized source checkout, verify Vercel preview protection in the existing project, and run these checks against the resulting nonproduction URL before claiming success. |

## Acceptance overview

| Area | Must preserve | Primary acceptance |
|---|---|---|
| Darwin OCR | Screenshot file, left-click clipboard, Ctrl+V, multiple same-deal images, manual corrections, undo | 1080p / 3440x1440 / 1140-high, JPEG/crops/blur, repeated import, no wrong accepted value |
| Queue Alert | Persistent watch after multiple alerts, crop detection, minimize, independent PC/phone | Actual selected-area event sequence, acknowledgement, minimize/restore, unfocused and capture-loss boundaries |
| Finance | Base/total quoted, cash/lease/finance, APR, products, SPP, state tax | Preserve precise fictional fixture 620.71 / 701.93 / 2427.61, penny difference flagged |
| Products | Stable VSC/ESC, all catalog available, zero vs missing price, packages | No VIN/OCR needed for manual product selection; VSC not duplicated |
| Coverage | Full VSC term/miles; factory/CPO/AS-IS and exclusions; paired arrow rollouts | Same approved customer text and timings at same reveal step |
| Presentation | Bright Group 1, sharp transparent logos, mountain/vehicle blending, camera safe | 1920x1080, 1366x768, physical TV marked untested unless checked |
| Manager/menu | One product lane in Manager, one lane per Premium/Preferred/Value, aligned payments | No hidden material products or unreadable amounts |
| Store/recall | Store number/name/region, save/recall, duplicate deal protections | Multiple deals/stores, no cross-deal leak |
| Admin | Owner-only settings, invitations, access suspension, member isolation | Authoritative backend validation, not UI-only |
| Website | VINORYX branding, interactive fictional tour, correct sign-in | Verified real links/forms and private data isolation |
| Backup | Source history and separately protected live data | Restore to new temporary path with hashes |

Known issue: the 14,866,915-byte 3440x1440 PNG processed 22/22 fields alone but stalled at position 10 in a 12-case sequence (owner handoff report). The exact cause was not proven.
