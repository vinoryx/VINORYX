# R5.10.23 — opening and Manager visual refinement

## Requested outcome

Give the opening page a more deliberate automotive style, using the supplied reference as direction while preserving the approved header, presentation, menu and quick Manager workflow. Remove trim/package wording such as “Premium Package” from the opening vehicle title.

## Opening page

- The title now uses year, make and model only, with the vehicle as the strongest text in the body. Legitimate model distinctions such as Grand Cherokee L remain. Stored trim and package data are untouched.
- The congratulations message remains, with quieter typography above the larger vehicle name.
- A short Group 1 red accent replaces the full-width body divider.
- The OEM vehicle image fills a slightly larger area on the left, using contain sizing and a white backing compatible with transparent PNGs and opaque manufacturer JPEGs.
- A static navy curve with a pale contour and thin red edge gives the lower-right corner definition. It carries no text or controls.
- The Live on Zoom badge now has a compact navy treatment.

The shared header renderer and refresher are byte-for-byte unchanged. The official Group 1 artwork, manufacturer emblem, dealership name, bold customer name and smaller year/make/model header stay in their established positions.

The photograph occupies 3–54% of the canvas width and 36–92% of its height. Manager text and the live badge end before y=432 on the 1600 × 900 slide. The camera reserve remains right of 55% and below 48%; the new decorative curve may sit behind the presenter, while all important information stays outside that area. The progress indicator remains on the left.

## Manager controls

A 19-line CSS-only refinement gives the private Manager a deeper navy header, more consistent panel borders, clearer selected section tabs and a stronger primary Launch presentation button. Show menu keeps a coordinated secondary treatment, and focused fields/product rows have clearer contrast.

No Manager geometry, grid, spacing, responsive breakpoint, scroll container, event handler, input, navigation action or state logic changed.

## Brand reasoning

Group 1's [official company profile](https://www.group1corp.com/company-profile), reviewed November 20, 2026, lists Integrity, Transparency, Professionalism, Teamwork and Respect. It also describes presenting F&I products with pricing and information so customers can choose options suited to their needs.

This design interprets those principles through clear personalization, restrained visual detail and preserved menu clarity. It is not represented as an official Group 1 design standard or corporate approval. No extra slogan or values text was added to the customer presentation.

## Preservation and performance

Later slide bodies, warranty timelines, product reveals, customer menu, payment calculations, screenshot capture, VIN/photo resolution, saved deals and membership behavior remain unchanged. The opening adds only three static SVG paths; there are no additional image downloads, external fonts, filters, animated effects or loading steps.

The protected source SHA-256 remains `e74008e7c93ddb9bab0891ff8758a83ce227017d750bc97c148e0b8d5ee537e4`. Existing OEM catalog coverage and VIN paint connection requirements are unchanged from R5.10.22.

## Verification

108 focused regression checks passed across the opening, shared header, Manager layout, customer window, controller and hosted composition. The title check confirms that trim remains stored while the opening displays only year/make/model.

The browser preview verified the actual Mazda OEM image, opening typography, camera clearance, Manager section navigation with the outer document held at scroll zero, switching to the customer menu and returning, and later-slide removal of the opening-only decoration. Returning to the opening restored exactly one accent group and the loaded photo.

Screenshots use a synthetic customer and preview-only controls:

- [Opening page](screenshots/VINORYX_R5.10.23_opening.jpg)
- [Camera clearance](screenshots/VINORYX_R5.10.23_camera_clearance.jpg)
- [Manager styling](screenshots/VINORYX_R5.10.23_manager.jpg)

The temporary QA page and its controls are excluded from the published build.
