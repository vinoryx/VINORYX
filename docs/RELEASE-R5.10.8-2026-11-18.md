VINORYX R5.10.8 — Original branding restored
Release date: November 18, 2026

Scope
This release is based on the published R5.10.7 source and contains only the customer-header/emblem restoration and visible release labels. The separate unfinished capture/finance candidate is not included.

Changes
- Restored the original menu arrangement: Group 1 left, manufacturer emblem and store center, customer and vehicle right.
- Enlarged the existing manufacturer emblem, Group 1 mark, customer name and vehicle line. Long names still wrap.
- Enlarged the presentation emblem within its existing header area; the lower edge remains unchanged, preserving the dealer label and slide content area.
- Enabled the current Aston Martin brand in the existing emblem lookup, using the exact official manufacturer wings artwork. All 22 prior manufacturer assets remain byte-for-byte unchanged.
- Recovered missing/OTHER emblem makes only from matching VIN identity evidence. Explicit manual clearing, saved custom logos and cross-deal separation are preserved. This is a read-only branding resolver; it does not modify capture, vehicle, warranty or finance fields.

Preserved
Existing menu content, package controls, product selections, pricing, 1Care optional choice, slide decks, wording, order, animations, vehicle photos, camera area, Manager workflow, Queue tools and admin/member access behavior.

Verification
- 25 actual branding-module scenarios passed.
- Existing customer-menu DOM and optional 1Care scenarios passed.
- 12 presentation-launch scenarios passed.
- 88 inline application scripts parsed.
- 26 hosted program/admin test cases and 9 backend transaction scenarios passed.
- Source review confirms unchanged original logos, Group 1 artwork, bundled decks, model-photo module and customer menu HTML.
- Protected release decrypts to the exact tested member source; private owner Queue tools remain role-scoped.
Live browser rendering could not be checked because the existing browser-testing restriction remains in place. This release was checked through the actual application functions, DOM state, assets and source comparison.

Artwork provenance
Aston Martin official website icon-logo:
https://www.astonmartin.com/theme/10.3.53.0.1/assets/astonmartin/images/svg-sprite.svg
The exact vector geometry was rendered to an embedded PNG, with no remote image dependency at presentation time.
Official manufacturer reference:
https://www.astonmartin.com/en/our-world/news/2022/7/19/aston-martin-takes-off-into-new-era-with-brand-repositioning-and-new-iconic-wings-logo
