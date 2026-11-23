# VINORYX automotive theme review

Prepared November 20, 2026. **Review draft; not deployed.**

## Release state

This isolated draft starts from saved Site version 39, source
`bb38386fc52b766447a909dc1afe9cc3b53e4d4a`, including the prepared iPhone Home
Screen app work. The reviewed source also merges the subsequent header cleanup
and captured-store repair from saved Site version 40 at
`e6401527ffe3e29ff9655de8252987ca3c8ca7a3`.
Approved Site version 38 remains live at
https://vinoryx.super-ibex-0147.chatgpt.site.

The standing owner instruction in `AGENTS.md` requires a concrete preview and
Christopher's approval before publishing this new theme and phone update.
The earlier approval to release the vehicle-photo update does not approve this
subsequent draft. No deployment or hosting/access change was made. Work in the
original recovery checkout, including concurrent edits, was left untouched;
its subsequently committed header/store changes were merged from source history.

## What changed

- **Website:** a cinematic graphite hero using the existing automotive image,
  stronger typography, restrained blue accents, cleaner navigation and spacing,
  and a coherent dark/light section rhythm.
- **Customer presentation:** sharper type, quieter silver trim and refined
  surfaces while preserving the mountain scene, opening sequence and coverage
  graph geometry.
- **Customer menu:** light package surfaces with graphite payment panels,
  aligned headings and values, and compact product summaries. Native details
  retain each complete custom description and contract information.
- **Manager:** coordinated Light/Dark palettes, clearer contrast and restrained
  surfaces, retaining the compact controls and product lane. The separately
  requested header cleanup and captured-store repair are included: the music
  and desktop controls stay removed, and Appearance and window utilities use
  their original controls inside More.
- **Owner console and iPhone installation guide:** matching visual treatments
  using the existing routes, account gate and installation flow.

The ten application files changed for the theme are `lib/console.mjs`,
`lib/customer-theme.js`, `lib/iphone-app.mjs`, `lib/opening-cover.js`,
`lib/workspace-theme.js`, `protected/showcase.html`, `public/admin-hub.css`,
`public/showcase-tour.css`, `public/showcase.css` and `public/iphone-app.css`.
The last adds a scoped stacking correction so the open More menu stays above
the section navigation on phones. Review documentation and
the standalone preview accompany those changes.

## Existing behavior retained

The theme preserves screenshot import and left-click paste, native Queue alerts,
transparent Group 1 branding and its red underline, manufacturer emblem and
dealership header, and the bottom-right presentation camera reserve. The
opening headline remains **Congratulations!**

VSC stays first and maintenance stays last. Prices and coverage terms use the
existing deal records and calculation engine. Package payment controls remain
direct children of their package, below the protection list and outside its
scrolling area. The separate SPP payment and term remain distinct from the
vehicle payment. Full custom wording remains available in native expandable
details. Switching appearance does not rebuild the Manager or restart its
queue or presentation state. The newer request to retire the music/app-media/
desktop-audio extension supersedes the prior audio-control request; that
extension remains removed. The header/store repair is documented separately in
`HEADER_CAPTURE_REVIEW_2026-11-20.md`.

No vehicle-photo asset or catalog mapping was changed. Existing picture
variants and source labels remain intact.

## Review preview

Open [VINORYX_Theme_Preview.html](preview/VINORYX_Theme_Preview.html) for the
self-contained review. It contains the actual website styling and a fictional
demonstration of the presentation/menu direction. It is not the complete live
application or a substitute for the real application checks below.

## Validation evidence

Browser checks used the real composed application with synthetic review data:

- At **1363 × 766**, all seven closed product rows fit visibly in the customer
  menu. Payment values remain 30px and coverage terms 13px.
- Expanding a product reveals its complete wording; only the product list
  scrolls, while the package payment stays visible below it.
- Native package selection continued to work. The illustrative Preferred
  selection displayed **$633.22** for the vehicle payment, plus a separate
  **$100/month SPP for 24 months**. These are fictional review figures.
- Opening and coverage presentation launches were checked in the browser.
- At **390 × 844**, the responsive Manager, larger phone controls, website
  homepage and installation guide were checked visually. This was a browser
  viewport check, not physical iPhone Safari testing.
- After the header/store merge, the cleaned Manager header and the original
  Light/Dark controls inside More were checked again. A phone layering issue
  was corrected and visually verified: More's rows now remain above the section
  navigation while the page and menu both retain scrolling.

The final merged-source check passed **171 test entries**: 159 in the focused
integration run, followed by all 12 protected-source OCR cases with the required
fixture configured. No failures or remaining skipped cases in that set.
The access script also ran its 44 internal cases successfully; it is counted as
one entry in the 171 total. Earlier theme-only and compact-menu runs passed
112 and 42 entries respectively.

The **final merged-source production build passed all five stages**, including
the phone More-menu stacking correction. JavaScript/CSS parsing and
`git diff --check` also passed. Final browser review confirmed the actual merged
menu still fits its seven Premium product rows and aligned bottom payments.

The actual touch-device embedded customer view has existing unit-test coverage;
physical iPhone installation, Safari sign-in, keyboard and photo-picker behavior
remain unverified. This theme does not establish worldwide OEM-photo coverage
or enable or verify phone push notifications. The iPhone implementation remains
the previously prepared online Home Screen web app, not an App Store binary.

## Design references

The direction adapts the references' visual principles while retaining VINORYX
and Group 1 identity. It uses existing VINORYX assets rather than copying brand
website imagery or navigation code.

- [Porsche USA](https://www.porsche.com/usa/): vehicle-led imagery, short
  headlines and a clear browsing hierarchy.
- Porsche's official design-system guidance for
  [color](https://designsystem.porsche.com/v4/tokens/color/),
  [typography](https://designsystem.porsche.com/v4/tokens/font/),
  [spacing](https://designsystem.porsche.com/v4/tokens/spacing/) and
  [motion](https://designsystem.porsche.com/v4/tokens/motion/).
- [Bugatti's official website design explanation](https://newsroom.bugatti.com/en/press-releases/a-dynamic-immersive-and-captivating-experience-bugatti-presents-its-new-website):
  curated automotive scenes, immersive progression and restrained atmosphere.
  The current Bugatti homepage returned HTTP 403 to the research tool; this
  reference documents its published design approach, not a verified inspection
  of every current homepage detail.
