# R5.10.22 — OEM vehicle opening page

## Result

The opening page keeps the approved white, navy and red header while giving the vehicle photograph a larger area on the left. The customer's name remains bold in the top-right header with smaller year, make and model below it. The manufacturer emblem and dealership name stay centered, and Group 1 branding continues to use the existing official artwork.

The congratulations heading and vehicle description stay above the red divider. Christopher Craig's name, Virtual Finance & Insurance Manager title and Live on Zoom indicator move to the upper right, above the camera area. No tagline, gradient, decorative diagonal or additional welcome text was added.

On the 1600 × 900 canvas, the photo occupies x=64–864 and y=337.5–823.5. The manager block ends at y=427. The lower-right area beginning at x=880, y=432 remains available for the presenter, based on the supplied screenshots. The footer remains on the left.

## Automatic image selection

The current canonical VIN, year, make and model trigger an asynchronous lookup with a 250 ms debounce. Opening the presentation never waits for that lookup. A suitable existing model illustration can display immediately; the fetched OEM image updates only the image node.

Selection priority is an explicitly uploaded VIN photo, an explicitly chosen model illustration, then the automatic OEM catalog image. Removing a VIN upload immediately restores a cached OEM image when available. New-deal, VIN, year/model and form-replacement guards reject stale results. Failed requests and broken images have bounded retry cooldowns instead of repeating during every Manager redraw.

The new manufacturer manifest adds 41 verified exact year/model combinations: 40 Mazda records and the 2022 Jeep Grand Cherokee L. It includes the requested 2024 Mazda CX-50 Premium image, five Mazda paint variants and two Jeep paint variants. Existing native GM/Ford illustrations remain available. This release does not promise universal imagery for every make and year; unsupported vehicles retain their available illustration or show no fabricated replacement.

The Manager's existing Vehicle photo section now includes lookup status and **Refresh OEM photo**. No second vehicle input or additional required step is introduced.

## VIN paint availability

The authenticated `/app/vehicle-media` endpoint can use Auto.dev's OEM build service when a server-side `AUTO_DEV_API_KEY` is configured. It accepts paint only from an exact-VIN build record with matching year, make and model, one unambiguous exterior color, and no missing-color/error flag. Catalog color choices never establish a VIN's paint.

The image is labeled as a VIN color match only when verified paint also matches an explicit OEM image variant. Otherwise the customer sees **OEM model photo · Color may vary**. Actual paint is not guessed from VIN characters, recolored, or inferred from the catalog's default image.

**Production has no connected OEM build-data credential as of this release.** The OEM year/make/model fallback works now for supported catalog entries. The Manager reports that the VIN color source is not connected. No provider account or subscription was created, and no environment variable was changed. Exact VIN paint remains dependent on a connected, authorized build-data service and its coverage.

Source details and catalog limitations are recorded in [OEM vehicle image sources](OEM-VEHICLE-IMAGE-SOURCES.md).

## Access and performance

The new endpoint inherits the existing owner/approved-member and beta authorization gates. It requires a same-origin URL-encoded POST, limits inputs to 4 KiB and returns private, no-store JSON. Provider credentials stay server-side. The service uses fixed upstream URLs, a three-second request timeout and a 2 MiB response limit. Only the public model catalog is cached server-side; VIN results are not persisted, logged or cached there. The client uses a bounded in-memory cache and no polling.

The sealed program, product calculations, prices, coverage terms, saved deals, import workflow, controller layout, later slide bodies and shared presentation header were preserved. The protected source SHA-256 remains `e74008e7c93ddb9bab0891ff8758a83ce227017d750bc97c148e0b8d5ee537e4`.

## Verification

120 focused checks passed: 43 access checks, 18 hosted composition checks, 21 opening/shared-header checks, 17 server media checks, and 21 photo/resolver checks. These cover wrong identities, stale requests, upload priority/removal, timeout and image-error fallback, exact paint matching, missing provider configuration, authorization and same-origin protection.

The browser preview loaded Mazda's actual 1000 × 575 OEM image in the separate customer window. It verified the clean opening page, the camera reserve, photo removal when advancing and restoration when returning, and the Manager's status/refresh control. The preview used synthetic customer data and a preview-only transport returning the same manifest contract; endpoint authorization and provider behavior were tested separately. No real VIN paint result was claimed or simulated as verified.

- [Opening page](screenshots/VINORYX_R5.10.22_oem_opening.jpg)
- [Camera clearance](screenshots/VINORYX_R5.10.22_camera_clearance.jpg)

The temporary QA page and controls are excluded from the published build.
