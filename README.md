# VINORYX v73 engineering handoff

Exported from the saved Site v73 candidate, source commit `d263892ab3aaf913b548e2117d40cbc767e3a182`. The exact saved archive receipt is `sha256:a679e7770966fa525058b9d82d9718eec1167214d43a64409513a5ac9e58ab92`. Production is v59. This package contains sanitized editable inputs to v73. SOURCE_PROVENANCE.json records the source identities and intentional sanitation.

## Start in Codespaces

Use Node 22.13 or later. The devcontainer installs dependencies and generates a fresh local encryption key.

```sh
npm ci
npm run setup:local
npm run dev:codespace -- --host 0.0.0.0 --port 4173
```

Open the forwarded port at /app. Keep the Codespaces port private. This launcher uses a fictional owner and an in-memory SQLite database. Restarting clears its server-side data. Browser deal recall remains local to that browser.

```sh
npm run check:handoff
npm run build
npm test
```

The existing tests remain supplied. Two historical v49 tests need their separate fixture. Run focused checks for the code being changed. A fresh install/build of this exported package has not been claimed as verified. The export served v73 at /app and the native script syntax check passed. The previous v73 Sites build passed.

## Source map

- native/program.html is the editable native application, including presentation assets, slides, OCR, finance, product and vehicle logic. Its legacy R5.10.9 input marker identifies the unchanged native base. v73 is assembled by lib/hosted-program.mjs with the current modular integrations.
- lib/manager-command.js and .css, manager-layout.js, workspace-theme.js and controller-main.js own the current cockpit. The visible authoritative label is siteBuild in lib/hosted-program.mjs.
- lib/darwin-* and the bundled public/ocr files supply the actual local OCR.
- protected/queue contains Queue source. scripts/build-queue-embed.mjs regenerates lib/queue-embedded.js after Queue changes.
- lib/vehicle-*.mjs, vehicle-*.js and catalog JSON, plus public/vehicle-images, supply the image and paint integration.
- app, worker, db, drizzle, scripts, vendor, package-lock.json and configuration retain the hosted application and its dependency versions.
- development reuses the existing private-preview request adapter and canonical source composition for a local fictional owner. Its authentication is exclusively for local development.
- tests/fixtures/fictional-darwin.png and the existing screenshot matrix contain fictional data.

## Changes already present

Precision Cockpit with a product table, contextual editor, finance controls, selling tools and permanent Base/Premium/Preferred/Value/SPP dock. Zoom reserves top-left space with one-person, two-person and Off behavior. v73 tightens that spacing. OEM photo and named paint choices, local OCR/prices/store recognition, deal recall, product customization and Queue remain integrated.

Preserve VSC's editable suggested term of twice the original applicable OEM basic warranty duration when verified/manual terms are absent. Preserve the $149 1Care selling cap and lower valid values.

## Protected presentation

Preserve customer slide sequence, reveal position/timing, arrows, animations, wording, Group 1 graphics, camera-safe positioning and customer menu. A Manager-only request authorizes Manager changes. native/program.html is shared source. Compare its presentation behavior before changing it.

## Runtime configuration and sanitation

.env.example retains runtime names with blank secret values. OWNER_EMAIL is a fictional local identity. PROGRAM_R5109_KEY is generated into ignored .dev.vars only by setup:local. The generated encrypted asset is ignored too. Production keys and encrypted historical programs are excluded. Contacts use an empty seed. Historical screenshots, standalone review HTML, original git history, production databases, customer screenshots and local browser state are excluded. Access tests use fictional addresses.

Hosted execution requires Sites-authenticated request headers and the existing DB D1 binding. OWNER_EMAIL, optional BETA_TESTERS, PROGRAM_R5109_KEY, optional provider keys AUTO_DEV_API_KEY and IMAGIN_CUSTOMER_KEY, and VINORYX_RELEASE_MANIFEST must be supplied in the destination environment. DESKTOP_FILE_ID/PROGRAM_KEY remain legacy optional paths. Queue phone pairing/notifications require real destination-specific credentials and browser permissions. Production data and existing pairing must stay in their current database.

npm run build compiles the existing Workers/Vinext hosted entry after setup:local creates a development-only sealed native input. The hosted endpoint's identity checks are retained. A public Codespaces tunnel is unsuitable for the fictional-owner adapter. Bindings, protected asset encryption and Sites identity must be configured through Work at final integration.

## Known remaining issues

Global OEM photo/paint availability depends on supported catalog entries or configured providers. Selected display paint is not VIN-verified paint. Physical phone alert delivery and workplace background capture need device verification. A standalone Review Links shortcut remains absent. Screen proportions still need user acceptance. Native test coverage for historical v49 fixtures remains optional/skipped until those artifacts are available.

## Return to Work and Sites

Return the isolated branch name, exact commit, changed files, test/build output and any migration requirements. Work should fetch that exact source, review the diff against this handoff and restore the original Sites project binding from .openai/hosting.json. Keep the live database, account namespace, permission policy, Queue pairing and version history.

Changes to native/program.html must be resealed with the authorized destination key through scripts/seal-program.mjs. Use the same member source preparation as development/compose.mjs to strip the embedded owner integrations before sealing. Never transfer a live key into GitHub. Changes to Queue must regenerate its embed. Compose and verify the exact candidate, save it as the next Sites version with matching source/archive hashes and open a private preview. Publish only after explicit approval of that exact saved candidate. Rollback changes code using the existing version selector, without restoring an old database.

## Copilot assignment

Inspect the existing source and HANDOFF.md. Work on this development branch. Prioritize reproducible bugs and readable local improvements. Keep native calculations and state ownership. Protect the presentation and existing business rules. Preserve source provenance and provide a small, reviewable diff with targeted verification. Return to Work for final integration and release approval.
