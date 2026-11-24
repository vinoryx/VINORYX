# VINORYX vehicle pictures and quick color — review draft

## Release status

Prepared after the owner's request for worldwide vehicle-model pictures and a quick color changer. This is a separate draft from approved live Site version 37. The standing preview-and-approval instruction in `AGENTS.md` applies. No production settings, provider credentials, people permissions or live records were changed to prepare it.

## What the user can do

The compact Manager header now shows **Picture color** before the sound controls. The dropdown and named thumbnail buttons switch the opening-slide picture without restarting the presentation or changing deal fields. The selected name, source and available choice count are visible. Provider-supplied paint swatches are used only when the provider actually returns them; other choices use their real image thumbnails.

**Add model photo** opens **Reusable model photos**. Enter a picture color or label and choose a PNG, JPEG or WebP. The library accepts any valid year, make and model, including non-Latin names, without requiring a VIN. It stores up to eight named variants for that exact model identity. Reusing a label replaces its image while keeping its selection ID. Removing a variant leaves the other pictures intact. These photos are saved for the signed-in account **in that browser**, and are available for subsequent deals with the same exact year, make and model. They do not synchronize between computers or accounts.

Uploads are reduced locally, retain transparency, and are re-encoded to strip metadata. Each saved variant is bounded below 300,000 data-URL characters; storage failures leave the earlier record intact. Late uploads and color changes cannot cross a new-deal/import/form boundary. Existing VIN-specific uploads and explicit native model-image choices retain priority.

The approved mountain presentation, centered customer header, Group 1 branding, lower-right presenter area, package menu, calculations, compact Manager and People & access behavior are preserved.

## Actual automatic coverage

The existing bundled catalog remains **42 exact year/make/model entries**: 40 Mazda entries, 2020 Acura TLX and 2022 Jeep Grand Cherokee L. Three entries have color variants, with 16 variants in total. The existing official Mazda catalog and exact Acura model-page lookups remain available. This draft does not claim that a worldwide OEM-photo catalog has been acquired or populated.

An optional IMAGIN.studio connector extends lookup beyond the bundled sources when a licensed customer account is configured. It supplies **rendered vehicle images**, which the interface labels as renders. It is not described as literal manufacturer photography. The production environment had no IMAGIN customer identifier or VIN-paint provider key when this draft was prepared.

When no source is connected or no exact picture is available, Manager explains the missing state and offers **Add model photo**. It does not invent an OEM image, choose a nearby model year, or tint paint/glass/wheels to simulate factory colors. A display color remains separate from genuine VIN build-paint evidence.

## Provider setup and verification

Only set the following production runtime variables after the owner supplies a licensed account and approves the reviewed release:

| Variable | Meaning |
| --- | --- |
| `IMAGIN_CUSTOMER_KEY` | Licensed public CDN customer identifier. This identifier necessarily appears in the browser's direct image URL; it is not a bearer/API secret. Never place a secret token here. Demo identifiers are rejected. |
| `IMAGIN_IMAGE_FILE_TYPE` | Optional `jpg`, `png` or `webp`. Default `jpg` maps to the documented API value `jpeg`. Transparent formats require the appropriate provider entitlement. |
| `AUTO_DEV_API_KEY` | Existing separate optional VIN build-paint source. This does not provide worldwide photographs and is never exposed to the browser. |

Known OEM sources have priority. For other vehicles, the adapter requests `getPaints?target=car` for the entered model identity. It requires exact make/model/year response identity, available and orderable paints, and independent matching headers on every emitted image. Missing headers, wrong years/models, generic placeholders and reported substitutions are rejected. Provider paint choices are never upgraded to verified VIN-photo matches.

Each lookup uses one shared three-second provider deadline, a 256 KiB metadata limit, at most twelve distinct colors and at most thirteen image HEAD checks, with four checks in flight. Successful proprietary paint data is not cached or coalesced across server requests/users. The browser retains its existing short in-session cache. Only failure statuses have a bounded server backoff. Provider image bytes are displayed directly from its CDN and excluded from local background removal, re-encoding and recoloring. No live provider calls or billable test requests were made without a licensed account.

Before enabling the connector, verify representative models and colors from the actual licensed markets, confirm permitted presentation/export use and HEAD billing with the provider, and select a licensed image format. Strict matching deliberately favors an explicit missing-picture state over a plausible but wrong vehicle. No provider has been verified here to cover every historical model, market, trim and paint worldwide.

## Primary documentation

- [IMAGIN usage and licensing](https://docs.imagin.studio/api-integration/manuals/getting-started)
- [Vehicle paint payloads](https://docs.imagin.studio/api-integration/manuals/paint-data-and-api-behavior)
- [Image matching response headers](https://docs.imagin.studio/api-integration/manuals/cdn-return-header-behavior)
- [Image substitutions and availability](https://docs.imagin.studio/api-integration/manuals/getimage-api-behavior-and-timing)
- [izmostock photographic coverage and licensing FAQ](https://www.izmostock.com/faqs-en-us.htm) — an alternative to evaluate if actual studio photography is required; no integration or subscription was purchased.

## Review evidence

Focused automated checks cover exact and Unicode identity, available paint variants, wrong-model and substituted-image rejection, provider licensing boundaries, stale requests/uploads, saved-photo replacement, storage failures, the visible compact-header position, account isolation and the existing protected access route. The real composed application is reviewed with a synthetic customer in an isolated local fixture; it uses the actual source modules and local catalog assets, not production records. Live worldwide provider delivery remains unverified until a licensed account is connected.

- **120 focused photo/provider/composition tests passed, zero failures**, including the original standalone program composed with these source modules.
- The separate existing access checks also passed: 24 directory cases, 44 portal cases and 10 People & access route cases. These used synthetic identities and local test databases.
- The production build completed successfully with the Sites build helper.
- Browser observation confirmed the exact 2020 Acura TLX catalog image, the visible named quick choices, and a live change from Performance Red Pearl to Platinum White Pearl while staying on the opening slide of the same 14-slide presentation.
- Browser review exposed a header flex-basis error that pushed toolbar rows down. The corrected row now has intrinsic height and `flex: 0 0 auto`. After this correction, a browser URL-policy denial blocked reloading the preview. No bypass was attempted.
- **Final visual verification of that sizing correction and the real file-picker upload interaction remain incomplete.** The latter timed out during the affected layout review; local upload, replacement, stale-state and storage behavior passed automated tests. Do not represent this as a completed end-to-end browser upload check or a fully reviewed release.
