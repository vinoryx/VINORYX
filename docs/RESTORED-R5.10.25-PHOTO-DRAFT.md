# Restored R5.10.25 and photo update draft

## Production status

R5.10.25 was restored on November 20, 2026 at 5:04 p.m. Central at Christopher Craig's explicit request. Saved Site version 26 is the approved live baseline, source `420ca510fd35078d139497d2dec3d446674e3ff9`. The supplied opening and coverage screenshots exactly match this release. Its original F&I menu, Manager layout, mountain theme, header and camera space are restored.

This source draft starts from that complete baseline. It is **not approved for deployment**. Subsequent commits and saved versions are not evidence of approval or publication. See the root AGENTS.md for the mandatory owner approval rule.

The platform permission tool returned an internal error when asked to enable Ask before writes. No automatic platform lock is claimed. The explicit owner instruction remains binding: complete the work, show its preview, then obtain approval for that exact version before publishing.

## Photo-only changes proposed for review

- Add the 2020 Acura TLX's eight original catalog color images and its official manufacturer model-photo fallback as same-origin assets.
- Match the TLX model when screenshot text appends Technology or A-Spec package wording. Do not match a different model or model year.
- Preserve the 2022 Jeep Grand Cherokee L's existing red and white image choices. Add a cached black model/color illustration and a cached Limited model fallback, with source provenance and explicit equipment/color limitations.
- Add a Picture color selector beside the existing Manager presentation navigation. This selects an existing original color image; it does not recolor or generate a car.
- Keep picture choice scoped to the current VIN and deal. Cancel stale requests, preserve uploaded photos, and avoid carrying a previous customer's picture into a new deal.
- Continue showing an available model image when VIN paint cannot be verified. A manually selected color is labeled as a selection, not verified VIN paint.

The Manager, customer menu, opening layout, presentation body, pricing, products, coverage, account namespace and access controls are the R5.10.25 versions. The existing sealed native program is unchanged.

## Sources and limits

The images are original files from manufacturer or authorized dealer model catalogs, not photos of an individual purchased car. No customer VINs or other customer data are embedded in the public catalog or its assets.

- Acura model/color source: <https://www.acuraofocean.com/acura-models/2020-acura-tlx/>
- Acura manufacturer fallback: <https://www.acuracertified.com/model-library/vehicle-models/tlx/2020>
- Jeep model/color source: <https://www.dodgechryslerjeepofkirkland.com/2022-jeep-grand-cherokee-l-specials-deals-lease-offers-specials/>

The Jeep black catalog image shows Summit-style grille/equipment. It supports year, make, model and a displayed color illustration, not exact Limited equipment. The Limited fallback shows brown paint. Both have a white studio background. The original transparent red image remains the default when it loads.

Automatic factory paint lookup is not connected in production. The existing optional build-data integration requires a configured provider and exact VIN/year/make/model agreement before reporting verified paint. This draft does not set up an account, subscribe to a service, add a secret or claim universal VIN image coverage. The included catalog remains limited to its supported Mazda models, the 2020 Acura TLX, and the 2022 Jeep Grand Cherokee L; existing uploaded/native fallback behavior remains available for other vehicles.

## Review and deployment boundary

Review images use a synthetic customer and synthetic VIN, with local model-photo responses. They do not demonstrate a live third-party VIN build-data lookup. The disposable full native preview must be removed before packaging. Test evidence and preview screenshots may be retained in docs; the plaintext native source must not be shipped publicly.

Only a photo-only update shown in a concrete preview is awaiting approval. Do not publish this draft in response to a request for more changes or feedback alone.

## Completed checks

- 88 targeted tests passed, including composition with the recovered native program, photo fallback, VIN/deal isolation, uploaded-photo preservation, opening geometry and the separate customer window.
- The production build completed successfully.
- Browser review at 1363 × 766 confirmed the black Acura catalog image in the original mountain opening, switching to white and back through the actual Manager selector, and the unchanged three-package customer menu. The photo stays on the left and the manager name stays above the lower-right camera area.
- Review captures: `review-r25-photo/acura-opening.jpg` and `review-r25-photo/restored-menu.jpg`.
- The disposable native HTML was removed from public assets before packaging.
- Compared with the approved R5.10.25 commit, only the image catalog, photo service/resolver, their tests, new image assets and review/instruction documents differ. The menu and layout modules match the approved baseline exactly.
