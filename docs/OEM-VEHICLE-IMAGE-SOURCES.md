# OEM vehicle image sources

Verified on 20 November 2026. These records support the customer presentation's vehicle image; they are not evidence of a particular VIN's installed options or paint.

## Manifest contract

`lib/oem-vehicle-images.json` is a JSON array. Each record contains an exact `year`, `make`, `model`, an HTTPS or bounded local `/vehicle-images/` asset `url`, `sourceUrl`, and `sourceName`. Optional `colors` records contain a catalog color `name`, its manufacturer paint `code` when verified (otherwise an empty string), and the corresponding image `url`. `imageKind` distinguishes manufacturer `oem` imagery from attributed `model` stock/dealer imagery.

The manifest contains representative catalog imagery, not photographs of the customer's individual vehicle. It supports a fast local lookup when a live catalog request fails. Some original files are bundled with recorded provenance; remote images still require network access. If a selected image cannot load, try the sourced model fallback before another catalog color, then omit it cleanly if all verified assets fail.

Matching must preserve distinct model variants: Grand Cherokee and Grand Cherokee L, Mazda3 Sedan and Mazda3 Hatchback, CX-50 and CX-50 Hybrid, and CX-90 and CX-90 PHEV are separate models. An unsupported year or ambiguous model must not silently receive the nearest year, a similarly named vehicle, or a different body style.

## Mazda USA

Primary source: [Mazda USA public incentives catalog](https://www.mazdausa.com/api/incentives/v3/76544?blockid=824742).

This public marketing endpoint returned HTTP 200 JSON. Its exact structure is:

```text
body.vehicles[].vehicleSpecialOffers[]
  modelYear: string
  modelName: string
  modelCodeWithYear: string
  modelImage: { alt, url }
  specialOffersWithVehicles[].image: { alt, url }
```

The manifest uses the exact `modelYear` and `modelName` association made by Mazda. Where available, a front three-quarter image from `specialOffersWithVehicles[].image` is preferred over a side-profile `modelImage`. All 40 Mazda model/year URLs extracted on the verification date returned HTTP 200 with `Content-Type: image/png`.

Coverage from that response:

| Model | Catalog years |
| --- | --- |
| CX-5 | 2023–2027 |
| CX-90 | 2024–2027 |
| CX-30 | 2023–2026 |
| CX-50 | 2023–2026 |
| CX-50 Hybrid | 2025–2026 |
| CX-70 | 2025–2026 |
| CX-90 PHEV | 2024–2026 |
| Mazda3 Hatchback | 2023–2026 |
| Mazda3 Sedan | 2023–2026 |
| MX-5 Miata | 2023–2026 |
| MX-5 Miata RF | 2023–2026 |

Mazda sometimes reuses an older filename under a newer catalog record. For example, the official 2024 CX-50 record associates the 2024 model with an asset whose filename contains `2023`. This is an explicit manufacturer association, not a guessed replacement year. The [2024 CX-50 specification deck](https://news.mazdausa.com/download/2024_CX-50_Spec_Deck.pdf) also states no exterior or color/trim changes from the preceding model year.

The [official 2024 CX-50 model catalog](https://www.mazdausa.com/api/vehicles/model/24c50) returned HTTP 200 JSON. `body.trims[]` includes `code`, `title`, `heroImage`, `sideViewImage`, and `trimConfigs[]`. It supplies several verified color-specific OEM images. These may illustrate a different trim's wheels or equipment; the presentation must keep them labeled as representative manufacturer imagery, even when paint matches verified VIN build data.

The five included 2024 CX-50 color images are Ingot Blue Mica, Machine Gray Metallic, Wind Chill Pearl, Soul Red Crystal Metallic, and Polymetal Gray Metallic. Their URLs all returned HTTP 200 `image/png`. The default is the 2.5 S Premium image in Wind Chill Pearl, visually checked at 1000 × 575 with a transparent alpha channel. No installed color is inferred from that choice.

Do not infer a paint code from the filename. Do not copy paint from a catalog default into the deal. Do not indiscriminately include records whose model year or trim code conflicts: the 2024 model response contained one `25C50PRT` record pointing at a 2025 image, which is excluded from the 2024 color list.

These endpoints are public website infrastructure, not a versioned third-party developer service. Their paths and content can change. Cache successful results and use the static manifest on a catalog timeout or malformed response. No `Access-Control-Allow-Origin` header was observed on the checked Mazda image responses; ordinary remote `<img>` display does not require canvas CORS access. Do not depend on reading these images into a browser canvas.

## Jeep / Stellantis

Primary exact-year catalog: [Jeep 2022 Grand Cherokee family CVD data](https://www.jeep.com/hostd/api/cvd/CUJ202220/CUJ202220_CVD.json), retrieved with HTTP 200 JSON. The path is used by Jeep's [official model comparison application](https://www.jeep.com/model-compare.grand_cherokee_wl.2022.html), not an invented image URL convention.

The catalog explicitly distinguishes `GRAND CHEROKEE LIMITED 4X4` (`CUJ202220WLJP74A`) from `GRAND CHEROKEE L LIMITED 4X4` (`CUJ202220WLJP75A`). `configurations[].image.defaultExtImage` contains the OEM IRIS rendering token, and `vehicle.models` provides the corresponding model configuration. The image API is `/mediaserver/iris`; Jeep's application uses `pov=fronthero` and supports image width, height, format, and background parameters. A 900 × 500 transparent PNG of the 2022 Grand Cherokee L Limited was successfully retrieved and visually checked.

Color references: [Jeep official 2022 Grand Cherokee exterior page](https://www.jeep-caribbean.com/new-grand-cherokee/exterior.html). Its embedded `ModelWalk` component contains explicit `2 ROW` and `3 ROW` configurators. The 3-row Limited configurator is the source of the corresponding Grand Cherokee L catalog color images. These are public manufacturer renderings; they do not establish an individual VIN's exterior color.

The default image is the verified US-catalog Grand Cherokee L Limited in Velvet Red Pearl-Coat. The separately verified Bright White Clear-Coat catalog image is also available. Gray, black, and silver image candidates returned server errors or timed out and are excluded; their presence in a catalog does not establish a working image URL. In particular, no gray Jeep image is promised by this manifest.

Some unused legacy fields in that page's component still refer to a 2020 Grand Cherokee. Do not use those fields for year matching. The visible 2022 page, explicit 3-row configurator, the vehicle render, and the separate 2022 US CVD model record together support this narrow catalog mapping. The optional configure links embedded in the old CVD response returned 404 on the verification date and are not used.

## Acura official model library

Verified on 20 November 2026. The [official 2020 Acura TLX model page](https://www.acuracertified.com/model-library/vehicle-models/tlx/2020) explicitly associates its `model-details-pano` with the [1900 × 700 manufacturer photograph](https://www.acuracertified.com/-/media/acura-certified-images/panos/tlx/1900/1900x700-TLX-20.jpg). The bundled `public/vehicle-images/acura/2020-tlx/manufacturer-model.jpg` matches those original bytes exactly: SHA-256 `0392c8abeb395d7a47da5e763eb6db08ec0e8ffe1b64cace747e6dc7224d142b`, 312,072 bytes. It is the automatic 2020 TLX opening photo. It is a full-scene photograph, not a transparent cutout, and its shown white paint is not evidence of the loaded VIN's paint.

Eight existing color display choices remain available. The black angled Carvana stock image and the dealer color catalog must retain `imageKind: model` and their own source labels. Selecting one changes the displayed picture only. It does not change the deal's paint information or make a generic stock color an OEM paint-code match. If a VIN-matched color image fails, the original official model photo is available before any unrelated color image.

For Acura model years absent from the bundled catalog, the service requests the exact model/year page on `www.acuracertified.com`. It accepts only an exact matching canonical URL, exact year/make/model heading, and the model panorama explicitly referenced by that page under the manufacturer's matching model directory. Navigation logos, redirects, mismatched years/models, nonmanufacturer hosts, oversized pages and timeouts cannot supply an image. This is a bounded model lookup, not an arbitrary web crawler. Successful public model lookups cache for one hour; unsuccessful lookups back off for 30 seconds. Coalesced requests share only public model data, never VIN or customer identity. The live 2020 page request and parser were both verified successfully.

The [2020 TLX manufacturer brochure](https://www.acuracertified.com/-/media/Acura-Certified-Images/Brochures/MY20/2020_TLX_Brochure.ashx) also contains angled color photographs. Their embedded originals are only 361 × 149 pixels and are not suitable for enlarging across a television; they were inspected but not substituted or AI-upscaled.

## VIN-specific paint: optional licensed build source

[Auto.dev OEM Build Data documentation](https://docs.auto.dev/v2/products/oem-build-data) and [endpoint reference](https://docs.auto.dev/v2/reference/getOemBuildData) document:

```text
GET https://api.auto.dev/build/{vin}?array
Authorization: Bearer <server-side API key>
```

`build.vin` must exactly match the requested, validated VIN. With `?array`, `build.exteriorColor[]` contains `{ name, colorCode, code }`. Here `colorCode` is a display hex color such as `#FFFFFF`; `code` is the manufacturer paint code such as `YZ`. They must not be interchanged.

The provider documents HTTP 200 as a build and HTTP 207 as a partial answer, with only VIN-certain values present and the rest identified in `missing`. A 404's `build` object contains an error and is not a build record. The implementation must reject unavailable, ambiguous, missing-color, conflicting-VIN, or contradictory-year/model results rather than filling an attractive default. Keep `ambiguity=false`; an inferred trim is not a verified build.

An installed color is only established by VIN-matched build or inventory evidence. The normal NHTSA [vPIC API](https://vpic.nhtsa.dot.gov/api/) is useful for manufacturer VIN-pattern decoding and vehicle identity; it is not a substitute for an individual factory build record. Its [public variable list](https://vpic.nhtsa.dot.gov/api/vehicles/GetVehicleVariableList?format=json), checked on the verification date, returned 145 variables and no paint/color field. Paint must never be derived from VIN characters or copied from the first available catalog color.

No provider account is created by this change. No API key, paid subscription, or universal VIN-color coverage is assumed. Without configured build access, the application can immediately display the supported exact year/make/model OEM image and keep the actual paint unknown.

For another licensed option, the [J.D. Power ChromeData VIN Descriptions integration guide](https://portal.jdpower.com/wp-content/uploads/2024/04/CVDIntegrationGuide_2026_February-2.pdf) describes OEM build provenance and explicitly warns that when an installed color cannot be determined, all available colors can be returned. Selecting the first color from that response would be incorrect.

## Presentation and operational rules

- Resolve asynchronously; do not delay launching the presentation.
- Bind each result and cached selection to the current deal identity and vehicle. Discard late responses after VIN or vehicle changes.
- Prefer a verified VIN color only when an OEM image for that catalog color is also available. Otherwise retain the exact model/year representative image and do not claim its color is the buyer's color.
- Never repaint an image, generate a vehicle, or label a general stock photo as an OEM photograph.
- Keep provider credentials on the server, and use only allowlisted HTTPS sources.
- Preserve source URLs and source labels for review. A publicly accessible asset is not proof of a blanket redistribution license; the dealership's existing brand/content rights remain the basis for use. Bundled assets retain original file bytes and per-asset provenance. No vehicle is recolored or AI-generated by the resolver.
