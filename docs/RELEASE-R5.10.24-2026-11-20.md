# R5.10.24 — Carbon, silver and blue redesign

The reference image now defines VINORYX's visual system across the website,
Manager, customer presentation and F&I menu. This replaces the restrained
R5.10.23 styling with a complete, coordinated theme.

## Customer presentation

- Carbon-black shared header, red top rule, metallic lower edge and electric-blue
  customer-panel outline on native, coverage, CPO/JM&A, catalog and custom slides.
- Original Group 1 logo artwork is retained. A local SVG display filter makes
  its black letters white on the dark header while retaining the red 1 and
  underline. The dealership line uses that artwork too.
- OEM manufacturer emblems use a silver plate so dark and colored official
  artwork stays readable without changing the emblem.
- Silver-white reading surface, subtle diagonal details and carbon/blue lower
  corner styling. Existing coverage graphs, product cards, limits and reveal
  groups keep their content and coordinates.
- Stronger opening typography and a larger automotive composition using the
  existing OEM photo resolver. The heading and header use year, make and model;
  the stored trim remains available to the deal workflow.
- Opening manager name and Live on Zoom indicator stay above y=432 on the
  1600 × 900 canvas. The car stays left of x=880. The lower-right 45% below 48%
  remains free of essential opening content for the presenter's camera.
- Customer waiting screen and window background match the theme.

## Customer menu

- Carbon header and branded dealer identity match the slides.
- Light metallic package cards, dark package headings, blue selected-package
  outline, clear payment amounts and visible finance/SPP terms.
- Menu-local SVG definitions make the Group 1 treatment work even when the
  menu is launched before the presentation.
- Existing package selection, pricing, responsive density and product scrolling
  remain native. On a short window, longer lists retain their existing scroll
  behavior rather than losing products or terms.

## Manager, website and account pages

- Carbon headers, red top rules, silver borders, graphite panels and black
  input fields; blue launch, selection, focus and navigation accents.
- Store lookup, product controls, CPO access, section navigation, camera space,
  follow-ups and all existing tools remain in place.
- Matched showcase, interactive demo, member portal and Admin hub styling.
- Static CSS/SVG only: no new image downloads for the theme, external fonts,
  dependencies, polling or animation loops. The existing photo service remains
  asynchronous and does not block the presentation.

## Verification

- 63 tests passed covering opening/shared-header rendering, native slide-family
  preservation, customer-window behavior, current-deal branding and hosted
  composition/access.
- 73 existing Manager, controller and tab tests passed using the native source.
- Website checks passed: Admin hub 15 tests, backend 9 scenarios, invitations
  11 scenarios and access 43 scenarios. CSS and JavaScript syntax checks passed.
- Live browser review used synthetic deal data and the actual composed native
  application: Jeep OEM opening, camera overlay, factory coverage, Premium Wrap
  including 1Care, catalog, multi-product menu, Manager, website and Admin hub.
- Customer selection of the Value package updated the Manager to the same
  $678.97 illustrated monthly payment; Premium selection returned to $698.63.
- Store 125 search displayed Group 1 Chevrolet Spring and McCall region.
- CPO section navigation left the outer document at scrollTop 0 and the header
  at top 8 px while the main details scrolled independently.
- Corrected observed native CSS conflicts that initially restored the old menu
  header, selection outline and Manager product-field colors.
- The protected program remains byte-for-byte unchanged: SHA-256
  `e74008e7c93ddb9bab0891ff8758a83ce227017d750bc97c148e0b8d5ee537e4`.
- Existing site audience and account permissions are preserved.

## Image behavior

The redesign retains the existing OEM image integration. Model photos are
marked “Color may vary” unless paint is verified; the theme does not infer paint
from a VIN or a reference image. The exact-paint provider remains optional and
is not configured by this release.

## Review images

- `screenshots/VINORYX_R5.10.24_opening.jpg`
- `screenshots/VINORYX_R5.10.24_camera_clearance.jpg`
- `screenshots/VINORYX_R5.10.24_menu.jpg`
- `screenshots/VINORYX_R5.10.24_coverage.jpg`
- `screenshots/VINORYX_R5.10.24_manager.jpg`
- `screenshots/VINORYX_R5.10.24_website.jpg`

The Manager review image contains local QA buttons. They are excluded from the
published application, as are all temporary QA pages and synthetic deals.
