# R5.10.25 — Scenic presentation theme

The opening now uses the mountain environment in the approved visual direction: a warm low-left horizon, several natural blue-slate ridges, and a reflective paved terrace. The same scene appears more quietly behind coverage slides and the F&I menu. The carbon header, Group 1 branding, silver trim and blue edge remain consistent.

## Presentation changes

- Added one local background-only image behind live slide content. No vehicle, text, customer identity or logo is baked into the background.
- Kept the upper content area bright so the customer, vehicle and manager information remain readable.
- Positioned the opening vehicle lower so its tires meet the paved foreground. The photo remains within the left 54% of the canvas.
- Preserved the camera reservation at x ≥ 880 and y ≥ 432 on a 1600 × 900 slide. Manager name and Live on Zoom badge stay above this region.
- Applied a stronger white veil to information slides and the menu so mountain detail remains visible without competing with graphs, coverage terms and payments.
- Retained native slide body coordinates, product reveals, calculations, menu controls and Manager workflow.
- Changed opening photo compositing to normal. The prior multiplication blend could put scenery through vehicle paint. Transparent OEM photos now retain their original color and alpha; uploaded or opaque photos retain their own pixels and backgrounds.
- Kept the existing OEM model-photo caption. This theme change does not verify a VIN paint color.

## Asset and performance

Runtime asset: `public/presentation/mountain-stage-r51025.webp`.

- 1672 × 941 pixels.
- 100,460 bytes (approximately 98 KiB).
- One versioned same-origin URL shared by slides and the menu.
- Static image and SVG/CSS layers only; no animation, new observers, timers, vehicle lookups or deal rebuilds.
- Existing silver gradient remains underneath as an image-failure fallback.

The background was created with the built-in image-generation tool, inspected, and converted to WebP at quality 87. The real Jeep and Mazda photos in the browser checks came from their existing official OEM sources. No generated vehicle was used.

### Background generation prompt

Use case: photorealistic-natural. Asset type: background-only photograph for a professional automotive presentation, landscape 16:9, ideally 2560x1440. Create a refined cinematic mountain setting seen from a broad empty polished paved terrace. NO car, NO people, NO text, NO logos, NO interface, NO buildings, NO railing. Quiet luminous pale cool silver-white sky fills upper 55–60% of the image, with only a few very soft thin natural clouds. Soft warm early-sunrise light glows low on the LEFT horizon, understated champagne/peach, no visible giant sun or flare. Realistic layered distant blue-slate mountain ranges extend across the entire image; highest gentle peaks at left/right around 62% height, a broad lower valley near the center. Mountains have natural fine texture and atmospheric depth, a lighter hazy distant layer behind a darker near layer. Horizon/terrace transition around 76% height. Bottom 24% is a smooth dark-silver lightly rain-wet paved terrace with subtle horizontal surface texture and soft realistic reflected sky/horizon, empty so a real OEM vehicle can be composited later. View is low eye-level automotive advertising photography with credible perspective; mountains remain far away. Overall palette: cool slate blue, pearl silver, charcoal ground, very restrained warm light at left. Bright neutral upper area for dark presentation typography; excellent detail in the mountains and ground; polished premium editorial realism, not sci-fi or fantasy. Do not include a vehicle or a car-shaped reflection. No neon, lens flare, foreground rocks or plants, overdramatic clouds, gradients disguised as landscape, carbon panels, borders or graphic decorations. Composition should be naturally beautiful and premium with ample quiet sky, balanced photographic contrast, natural depth and the visual feeling of a high-end car launch location at dawn.

## Validation

- 50 existing tests passed across opening cover, shared presentation header, customer window and hosted composition, using the actual native program source.
- Verified native body/graph/reveal preservation, current-deal identity guards, camera geometry, customer window sizing and role-correct source composition.
- JavaScript syntax, both modified CSS blocks and `git diff --check` passed.
- Browser verified the separate customer window with the real Jeep and Mazda OEM artwork, a camera-clearance overlay, the full Premium Wrap including maintenance, and the three-package menu.
- Both the Jeep and the inspected Mazda PNG contain transparency. The checked Mazda corner is RGBA 255,255,255,0; no artificial white backing is added.
- No application console errors were observed in the customer window; browser-extension metadata messages were unrelated.
- The sealed native program remains unchanged: SHA-256 `e74008e7c93ddb9bab0891ff8758a83ce227017d750bc97c148e0b8d5ee537e4`.

## Visual evidence

Screenshots use a synthetic customer and sample package values:

- `screenshots/VINORYX_R5.10.25_opening.jpg`
- `screenshots/VINORYX_R5.10.25_opening_mazda.jpg`
- `screenshots/VINORYX_R5.10.25_camera_clearance.jpg`
- `screenshots/VINORYX_R5.10.25_coverage.jpg`
- `screenshots/VINORYX_R5.10.25_menu.jpg`

To load this release in an existing session, save the current deal if needed, refresh Manager Controls, then reopen the customer presentation window.
