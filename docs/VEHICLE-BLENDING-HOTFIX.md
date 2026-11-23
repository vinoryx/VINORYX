# Vehicle image and dealership-name correction — November 20, 2026

The owner approved the previously reviewed Site version 35, which was published from source `749fa1cd7f065ba131bcd755cec848914ce522e9` as deployment `appgdep_6b00f039bde48191a59775656ec9d83a`. After reporting the 2026 Chevrolet Trax white image rectangle and missing dealership line, the owner directed: “NO FIX IT NOW FAST.” This correction is limited to those two defects.

## Vehicle image rendering

A shared photo layer now handles native model illustrations, VIN photo uploads and OEM-resolved pictures. It preserves existing alpha transparency; removes boundary-connected neutral studio backdrops; converts neutral studio floor shadows to transparent shadows; and softly feathers full-scene photographs when cutout treatment is not appropriate. It does not use multiply blending or replace the vehicle paint with the mountain colors. The original photo assets, source labels and VIN/color provenance remain unchanged. Uploaded transparent photos are no longer flattened onto a white canvas.

The exact previously bundled 2026 Chevrolet Trax illustration shown by the owner is the regression case. Its original WebP is RGB without alpha, so setting a CSS transparent background alone cannot remove its white pixels. Processing happens locally, with bounded image dimensions and a small cache. Serialised PNG results and shared styles project into the customer window. Current-source, element and deal-epoch guards reject late work after a photo or deal changes.

This conservative renderer is not a general subject-segmentation service. Non-studio imagery and browser-restricted images use feathered edges; they are not falsely represented as background-removed or VIN-specific photos.

## Dealership name

The display previously required a resolved store number even when screenshot import had captured a usable dealership name. The presentation and menu now show that current-deal captured name while store lookup remains unresolved. Confirmed directory identity remains first. Conflicts, placeholders and stale-deal identity are rejected. No dealership is inferred from vehicle make, and no store number or region is invented.

Group 1 artwork in the dealership name retains transparent blending, red 1 and underline. The approved Manager, presentation/menu layout, payments, audio controls and screenshot workflow remain the baseline.

## Verification

- 74 targeted checks passed for dealership branding, photo upload/resolution, opening, and hosted integration before final image matte refinement.
- 10 shared image-layer checks passed, including transparent images, studio background removal, enclosed white paint, floor shadows, enclosed underbody gaps, scenic fallbacks, and stale source/deal decode handling. Total: 84 targeted checks.
- Browser review uses the exact native Trax image and synthetic customer/deal information, including an unresolved sample dealership name.
- Final browser screenshot: `docs/review-controller-menu/VINORYX_Trax_Background_Fixed.jpg`. The saved version/deployment review record contains the final build status.
