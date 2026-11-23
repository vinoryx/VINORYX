# Header refinement review — November 20, 2026

Status: draft for Christopher's visual approval. Site version 33 remains live.

## Requested change

Remove the visible white background from Group 1 logos and center the customer name and vehicle together in the right-hand header section, balanced against the branding on the left.

## Implemented

- The original Group 1 artwork blends into the light stainless header using multiply blending. This covers the main slide logo, customer-menu logo, and inline logo in the dealership name. The original lettering, red 1 and underline are preserved; the source PNG bytes are unchanged.
- The brief dark customer-window preparing screen removes its white plate and uses the existing white/red logo filter, defined before the image loads.
- Shared presentation-header customer and vehicle text use the same centered anchor within the right column. Existing fitting limits and vertical positions remain.
- The menu centers both lines as a stack. Long customer/co-buyer names can wrap within that column.
- No changes to the Manager layout, product terms, calculations, menu payment placement, OEM plate, vehicle-image feature, or lower-right presenter area.

## Verification

- 42 existing opening-cover, shared-header, dealership-branding and customer-theme checks passed.
- 12 existing customer-window checks passed.
- Browser review used the native composed app with synthetic customer/deal data at 1363 × 766. Main and dealership-line logos have no visible white rectangle on the opening, coverage slide or menu.
- A long customer/co-buyer combination stayed within the right header column. The slide fit the name on one line; the menu wrapped it within the header. Bottom payment panels remained anchored.
- With the normal sample name, all seven collapsed Premium products fit without scrolling; all three payment panels remain aligned at the bottom (519.22–598.81 px).
- The preparing-screen treatment is covered by source review and the existing customer-window checks; its brief display was not captured for visual comparison.

## Actual preview captures

![Centered opening header](review-controller-menu/VINORYX_Centered_Header_Opening.jpg)

![Shared coverage header](review-controller-menu/VINORYX_Centered_Header_Coverage.jpg)

![Centered menu header](review-controller-menu/VINORYX_Centered_Header_Menu.jpg)

The sample Acura image is a stock/model photo with Black selected, not a manufacturer-original photo or VIN-verified paint. Existing image sourcing behavior is unchanged.

Publication requires Christopher's approval of this refinement. The earlier approval applies to live Site version 33.
