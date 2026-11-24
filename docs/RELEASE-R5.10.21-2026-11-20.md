# R5.10.21 — shared presentation header

## Requested outcome

Carry the approved R5.10.20 opening-slide header through the customer presentation, as a focused visual polish update.

## Result

Every current slide renderer uses the same header component: the opening, native introduction and product slides, factory coverage, CPO, AS-IS/JM&A limited powertrain, Premium Wrap, catalog, and custom products.

- Official Group 1 artwork with the red 1 and underline on the left.
- Manufacturer emblem centered above the resolved dealership name. Group 1 within dealership names continues to use the official logo.
- Bold buyer/co-buyer name on the right with a smaller year, make, and model line beneath it.
- The same white background, navy type, red top rule, and restrained dividers.
- Live name edits, deliberate clearing, long-name fitting, and stale-deal identity protections are retained.

The opening renderer owns the common header builder so later changes remain consistent. `presentation-header.js` applies it to the three native renderer entry points and refreshes the existing header text without restarting a reveal.

## Layout preservation

Legacy header nodes are removed rather than covered by another layer. Backgrounds, slide bodies, graph lanes, animation groups, and footers stay intact. Ordinary native slides retain their earliest title at 1.20 inches.

The coverage family keeps its existing card and timeline coordinates. Only its section title is compacted to 24px at y=121, in the space below the Group 1 logo and above the shared divider. Factory cards still begin at y=140 and the JM&A overlay at y=135. This avoids shifting content into the lower-right presenter area.

Menu layout, product choices, prices, calculations, imports, controller behavior, and the protected program asset were not changed. Unsupported future canvas formats keep their native header.

## Verification

141 focused tests passed across the shared header, opening cover, customer personalization, dealership branding, customer window, controller, manager tabs, and hosted composition. The actual protected-source composition and native launch guard were included.

The browser preview verified the opening, native introduction, warranty, Premium Wrap, catalog, and custom product paths through the separate customer window. A long buyer/co-buyer pair fitted within the right header column without approaching the emblem. Restoring the name updated the same visible header. No duplicate legacy identity header remained.

Screenshots use synthetic customer data:

- [Introduction](screenshots/VINORYX_R5.10.21_shared_header_intro.jpg)
- [Premium Wrap](screenshots/VINORYX_R5.10.21_shared_header_coverage.jpg)

The temporary QA route and controls are excluded from the published build.
