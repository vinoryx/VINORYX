# VINORYX owner instructions

## Approval is required before production changes

Christopher Craig explicitly requires a preview and his approval before any future website update is published.

- Requests to investigate, fix, improve, redesign, or prepare an update authorize implementation and testing in a draft only. They do not authorize a production deployment.
- First finish the proposed changes and relevant checks. Show a concrete preview and summarize precisely what changes. Wait for Christopher's explicit approval to publish that reviewed version.
- Keep the live website unchanged while preparing the draft. Do not enable automatic publishing on Git push, invoke production deployment tools, or change hosting/access settings to bypass this requirement.
- A specific instruction to restore a named or clearly identified existing version authorizes that rollback only. It does not authorize additional fixes or redesigns.
- User instructions in the current session remain authoritative. Do not infer approval from silence or an unrelated request.

## Approved live build

On November 22, 2026, the owner explicitly approved Site version 48. Sites published the saved archive for `63a2dad884d00bd0ca07aea0c12a11f7211864e4` to the existing VINORYX website. Deployment `appgdep_6b02cd83f75481919529312c0cad29b6` uses that archive and the verified v48 release catalog. Check Sites deployment history before relying on a version number in these notes.

The planned domain is vinoryx.com. The owner deferred registration until launch. The existing website and member app remain the working addresses. The next OCR and app improvements require their own private review and release approval.

### Earlier releases

Christopher instructed "Now release updates" on November 20, 2026, authorizing the saved vehicle-photo update. Site version 38, source `145e96665745bb4d81659f53b1c4098decff2178`, was successfully published as deployment `appgdep_6b010399f414819189c9306429377a8f` at `https://vinoryx.super-ibex-0147.chatgpt.site`. Version 38 was the approved live build at that time. Its access policy remains custom with the same owner and two external viewers. It adds the picture-color controls and reusable browser-local model photos described below; no worldwide photo license/provider was enabled. Native deployment succeeded, but the earlier final browser-layout/upload verification gaps remain accurately recorded.

Christopher explicitly approved the reviewed People & access repair, Site version 37, with "APPROVE". The exact reviewed source `93259af823aa031604baad73e185c9c36ad9257a` was successfully published as deployment `appgdep_6b00fb5407108191b24720a2b63b4892` at `https://vinoryx.super-ibex-0147.chatgpt.site`. Version 37 is the earlier approved access build. It adds a persistent editable directory and direct sign-in for listed people, inherits the version 36 vehicle-photo background and dealership-name fixes, and preserves the previously approved Manager, presentation, menu and Queue behavior. Release notes and the synthetic-account review screenshot are in `docs/ACCESS_REPAIR_REVIEW_2026-11-20.md` and `docs/screenshots/VINORYX_People_Access_Preview.jpg`. The existing custom/private Viewer policy is unchanged: Christopher remains the sole owner/administrator, with external viewers `jdenver@group1auto.com` and `mkusez@group1auto.com`, and no editors or groups. This approval covers the reviewed version 37 only; the standing preview-and-approval requirement still applies to future changes.

Christopher explicitly approved the reviewed Site version 35 workflow repairs with "APPROVE PREVIOUS THING SO I CAN SHWOCASE IT" on November 20, 2026. The exact reviewed source `749fa1cd7f065ba131bcd755cec848914ce522e9` was successfully published as deployment `appgdep_6b00f039bde48191a59775656ec9d83a`. It preserves the approved Site 33 compact Manager, rounded light presentation/menu, bottom payment panels, angled photo feature and store 102 alias, and centers the customer/vehicle header. Preserve this approved live behavior.

The earlier R5.10.25 baseline was restored at Christopher's explicit request on November 20, 2026: Site version 26, source `420ca510fd35078d139497d2dec3d446674e3ff9`.

The supplied reference images match these existing artifacts exactly:

- `docs/screenshots/VINORYX_R5.10.25_opening.jpg`
- `docs/screenshots/VINORYX_R5.10.25_coverage.jpg`
- The matching original menu is `docs/screenshots/VINORYX_R5.10.25_menu.jpg`.

Those historical screenshots remain design references. Site versions 35, 37 and 38 are earlier approved builds. A newer source commit or saved version is not proof that it is live or approved.

Keep the existing hosting audience, database, account namespace, saved deals and phone pairing. Code rollback must not restore a stale database or delete current records.

## Current draft reference

### Automotive theme — November 20, 2026

Christopher asked to continue the existing work and make the website,
presentation and menu match the level and style of Porsche USA and Bugatti.
The prepared theme includes saved Site version 39's iPhone Home Screen work and
the subsequent header cleanup and captured-store repair described below. It
uses a cinematic graphite website and coordinated Manager,
console and installation page, with a light customer presentation/menu, cleaner
typography, silver trim and dark selected-payment panels. Retain VINORYX and
Group 1 identity, native calculations/imports and Queue alerts, full expandable coverage
wording, payments below the product lists, separate SPP, and the camera reserve.
The draft and actual browser/test evidence are described in
`docs/THEME_REVIEW_2026-11-20.md`, with the self-contained review at
`docs/preview/VINORYX_Theme_Preview.html`. It is not deployed. Site version 38
remains the approved live build; the standing preview-and-approval instruction
applies before publishing this theme and the included phone/header work. The
music/desktop controls remain retired under Christopher's later request.

### Header cleanup and captured store identity — November 20, 2026

Christopher asked to remove the music and desktop controls, clean up the top, and fix store name, number and region after screenshot capture. This supersedes the older request for added audio controls: the Manager music/app-media/Windows mixer extension is now retired and is no longer composed into either hosted role. Native Queue alert controls remain within Queue.

The prepared header keeps New deal, Paste screenshot, Choose file, Launch presentation, Show menu and More visible, with the store identity and picture-color strip. Undo import, Fit TV, Meeting window and Appearance use their original controls inside More. Keep native listeners, focus, saved settings, the presenter reserve and financial behavior intact.

The capture repair recognizes supported whole-line Dashboard OCR boxes and joins two- or three-line dealership names using their own text height. It preserves a conflicting store ID/name across repeated enrichment and the native prepare/commit flow. Use the existing canonical ledger: 145 stores, with source regions still unconfirmed for 202, 209 and 403. Never infer those missing regions. The verified capture examples are 102 / Sterling McCall Lexus / McCall, 125 / Group 1 Chevrolet Spring / McCall, and 327 / Ira Ford Auburn / North East.

This draft builds on the separately saved iPhone version 39 and retains that work. See `docs/HEADER_CAPTURE_REVIEW_2026-11-20.md` and the self-contained `docs/preview/VINORYX_Header_Capture_Preview.html`. The native import tests use synthetic OCR, and the preview uses synthetic customer/store selections. They are not a browser upload or physical iPhone verification. The existing browser restriction remains in effect. This request authorizes preparation and testing; the standing preview-and-approval requirement applies before publishing this reviewed version.

### iPhone Home Screen app — November 20, 2026

After releasing version 38, Christopher asked, "After all that make this into an app for an iPhone". The next implementation adds Home Screen app metadata and the existing VINORYX icon, an installation guide, larger phone controls, and an embedded customer presentation on phones. It uses the existing account gate and online program. It is a web app, not an App Store/native binary. Browser-local photos, drafts and follow-ups do not automatically transfer from a desktop browser or between Safari and the installed app. ChatGPT planner notifications remain separate; installation does not enable or verify phone push. The standing preview-and-approval rule still applies to this subsequent phone update.

This prepared phone update is reviewed in `docs/IPHONE_APP_REVIEW_2026-11-20.md`, with a self-contained preview of the actual setup page at `docs/preview/VINORYX_iPhone_Install_Preview.html`. The production build and focused functional/access checks passed. Physical iPhone/Safari installation, sign-in, keyboard, photo picker and visual checks remain unverified because of the existing browser URL-policy block. The phone view preserves the original deal engine, retains desktop behavior, and keeps Manager available during screenshot-import preparation.

### Released vehicle pictures and quick color — November 20, 2026

The subsequent worldwide OEM-model-photo request has a separate source draft described in `docs/VEHICLE_PHOTO_REVIEW_2026-11-20.md`. It adds visible picture choices, an account/browser-local reusable exact-model photo library for any valid make/model, and an optional licensed IMAGIN connector. The bundled catalog is still 42 entries; no worldwide license or provider key has been acquired. IMAGIN assets are labelled renders and are excluded from local image processing. Never claim every worldwide model/year/paint is available from this draft.

The draft passed 120 focused photo/provider/composition tests and the production build. Browser checks confirmed live red-to-white picture switching. A final header height correction was applied after detecting overflow, but a browser URL-policy block prevented the final reload and end-to-end file-picker upload check. Those review gaps must be stated and resolved when browser access permits. Christopher's later "Now release updates" authorized publishing this saved version 38. The standing preview-and-approval requirement remains for subsequent updates.

Christopher subsequently selected the compact R5.10.29 Manager screenshot as the controller reference, paired with the previous R5.10.25 mountain presentation. He asked for an angled vehicle picture, a familiar matching three-package customer menu, and removal of the blue diagonal header line that can cross customer names. Preserve those changes, the native editors and calculations, and the lower-right presentation camera area.

Christopher explicitly approved the reviewed saved Site version 32 with "APPROVE!". Before publication completed, he requested more useful visible coverage detail, with payment numbers always at the bottom of each package. That combined revision and the lighter rounded theme were reviewed and approved as Site version 33, then published. Do not treat an unpublished newer saved version as an approved deployment.

Customer menu payment panels belong below their protection lists, aligned at the bottom and outside the scrolling product content. Keep complete plan descriptions available and preserve manager-written product descriptions. The owner also confirmed that Darwin's "Lexus Southwest Houston" identifies existing store 102, Sterling McCall Lexus, in the McCall region; use a specific alias, not a broad match to all Houston Lexus locations.

Christopher's approved presentation/menu direction restores the light reference theme with rounded pastel coverage/product boxes. Keep the stainless-steel header and trim, restrained electric-blue accents away from customer names, mountain scene, angled vehicle-image feature, personalization, and lower-right presenter reserve. The opening headline is exactly "Congratulations!". Preserve the compact Manager layout and all native data/financial behavior.

The current repair draft removes the remaining faint logo backing with true transparency, restores actual left-click screenshot paste, adds visible audio controls within the browser's real capabilities, and improves official OEM vehicle photo fallback. Preserve the exact logo lettering/red underline and centered customer/vehicle header. These additional repairs need a visible preview and approval before publication; approval for Site version 34 covers that reviewed version only. Do not claim browser controls can mute or skip arbitrary desktop applications without a working native integration. VIN paint must have genuine source evidence; model-photo/manual-color fallbacks must be identified accurately.

The next narrow repair addresses opaque white vehicle-photo backgrounds and a captured dealership name disappearing when its store ID is unresolved. Preserve all current controls, transparent Group 1 branding, and the approved layout. Remove studio backdrops without tinting white paint; keep image-source and VIN-color claims accurate. The owner then instructed "NO FIX IT NOW FAST" after being told these two defects would wait for another preview. That authorizes immediate correction of these two reported defects after verification; it does not authorize unrelated design changes. The standing preview-and-approval rule remains for other future updates.
