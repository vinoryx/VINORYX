# Historical R5.10.30-rc.7 offline preview

This preview serves the owner's actual recovered HTML, not native Site v49. The
server verifies its recorded SHA-256, binds to `127.0.0.1:4173`, and serves
only `/`, `/app`, `/candidate`, and the optional `/concept`. For the historical HTML, it
changes the remote base URL in memory and adds guards for external links and
windows. A restrictive
Content-Security-Policy blocks network connections and forms. The original
file is never edited. These safeguards are not a security certification; use
fictional data, avoid external links and never use this preview for real deals.

For a Codespaces preview, run `npm run dev:private` and open the private
forwarded `/candidate` address. This command requires an authenticated `gh`
CLI and checks port 4173's Codespaces visibility on every request; it responds
with an error if privacy cannot be verified. Codespaces authentication and
this check are not VINORYX application authentication, and changes to port
visibility can take time to propagate. Confirm the port remains private.
The preview may disappear when the Codespace stops. Local browser storage in
this preview is not a backup.

To leave another preview on port 4173 untouched, set
`VINORYX_PREVIEW_PORT=4175` when starting `npm run dev:private`. The selected
port is checked for private visibility on every request; an invalid port is
rejected. The Codespaces gate is not member authentication.

The VS Code task **VINORYX historical offline preview** and
`node scripts/recovery-preview.cjs` remain available for local offline
testing; they do not enable the Codespaces visibility check. Do not expose
them through an unverified port.

`/candidate` generates a separate in-memory R5.10.30-rc.7 variant: a
hash-verified embedded Queue frame-read retry, Manager-only typography and
spacing, and narrowly scoped OCR buyer/co-buyer extraction changes. `/app`
remains the baseline. The candidate is not v49 and is not a production release;
the source export is never overwritten.

The candidate's capture cards remain review-required after manual entry or a
store-directory match; neither establishes that a deal was verified. Card
details and the payment, product-total and warranty review banners can be
expanded in Manager Controls. The compact banner summary remains visible while
details are collapsed. Unexpected customer standby messages are replaced with
a neutral message and reported to staff; this does not verify every possible
presentation error path. These changes apply only to this historical candidate.

The historical candidate preserves the original presentation artwork references
by default. A separate, unapproved visual proposal substitutes inline silver
mountains and a light satin footer, red accents, and a missing-photo label. It is
enabled only by `prepareCandidate(html, { presentationProposal: true })` in
isolated tests; the preview and static build do not enable it. The original
photograph is still missing, and the reported green blur was not reproduced in
the local fictional opening slide. No visual replacement is approved.

The existing historical VIN identity flow is additionally gated by the same
check-digit validation used by its screenshot reader. An invalid captured VIN
is rejected before applying those vehicle details, and Manager must review the
result. The existing decoder remains blocked by offline CSP; its success and
failure tests use mocked responses, not a live service. The historical photo
resolver refers to a missing `/app/vehicle-media` backend, and rights and
privacy authorization for automatic image sources have not been established.
The optional visual proposal retains exact-model local overrides and shows a
neutral label when an image is unavailable. Do not send VINs to a service or
publish historical photos without the required authorization and licensing
review.

Import warnings stored with a historical deal remain visible in the compact
staff review summary after navigation and recall. They are not marked resolved
by showing them; customer separation has only been checked on the tested paths.

The HTML ZIP does not contain `/iphone-app.js`, `/manager-review.js`,
`/iphone-app.css`, `/manifest.webmanifest`, or `/icons/vinoryx-180.png`.
It also does not contain the referenced `/ocr/tesseract-5.1.1/` runtime.
Authentication, server APIs, external resources and integrations are unavailable
in offline mode. Do not infer the behavior of the complete application.

### Optional local OCR test mode

Run `npm ci --ignore-scripts --no-audit --no-fund`, then start
`VINORYX_LOCAL_OCR=1 node scripts/recovery-preview.cjs` or the VS Code task
**VINORYX historical OCR preview**. Use only one preview task at a time; both
use port 4173. The server serves an explicit allowlist of locally installed
Tesseract.js 5.1.1, compatible core 5.1.1 and English language data. It enables
same-origin connections, same-origin workers and WebAssembly in this mode;
external connections remain blocked. The default preview still serves no OCR
assets and blocks all connections. `node_modules` and browser caches are not
committed. The proprietary `/ocr/vin-fast-v1` specialization remains missing;
the generic English model is not a replacement for that model or v49 assets.

The packages are pinned with npm lockfile integrity hashes: Tesseract.js and
its core are Apache-2.0; the language package is MIT and its upstream tessdata
is Apache-2.0. See package notices and the official
[Tesseract.js installation documentation](https://github.com/naptha/tesseract.js/blob/v5.1.1/docs/local-installation.md)
and [tessdata license](https://github.com/tesseract-ocr/tessdata/blob/main/LICENSE).
Browser tests need Playwright's matching Chromium and any OS libraries;
`npx playwright install chromium` installs the browser when missing.

### Private static build

`npm run build:historical` verifies the original export hash, applies the
existing candidate changes, and writes the baseline, candidate and pinned OCR
assets to a new directory under `.vinoryx-private-recovery/`. It never modifies
the original. Run `npm run serve:historical -- <printed-directory>` to serve
that build on loopback port 4173 with the offline CSP and route restrictions.
The directory is private local test output, **not an approved deployment**:
the export requires privacy review and the missing backend and assets are not
supplied. Do not commit or publish the build; use fictional data only.

The build requires the owner-supplied export locally and cannot build from a
clean GitHub checkout alone. `npm run dev:historical` starts the existing
OCR-enabled in-memory preview instead. For offline-only regression tests,
`node scripts/historical-static.cjs build` omits OCR assets and blocks
connections. Each build creates a new private directory; remove only identified
build directories when no longer needed.

The optional `/concept` route serves the owner's supplied
`VINORYX_OWNER_CONCEPT_PREVIEW.html` from the ignored private recovery
directory, only if its SHA-256 matches the supplied review kit. It is a
standalone **design concept, not the application or v49**, and its controls use
fictional demonstrations. If the private file is absent the route returns 404;
a checksum mismatch returns an error. It uses the same network-blocking policy.

## Reproducible checks

- `node --test tests/historical-vehicle.browser.cjs` runs focused VIN and
  customer-photo checks with in-process browser response interception, so it
  opens no preview server port and makes no live VIN requests. It uses the
  private hash-verified historical source and fictional data. Set
  `VINORYX_EVIDENCE_DIR` to an existing private directory to save an after
  screenshot.
- `VINORYX_PREVIEW_PATH=/candidate node --test tests/recovery-preview.browser.cjs
  tests/queue-frame-retry.browser.cjs` runs browser checks against
  the already running **default**, non-OCR preview. It requires Node.js, Playwright and its Chromium
  browser. Use a fresh browser
  context and fictional data only; the test blocks non-local browser requests.
- The test covers Manager and Queue control rendering, screenshot import
  control presence, package selection, manual payment and tax entry,
  presentation launch and customer-name synchronization. It also checks
  synthetic Queue capture through compact/acknowledge/restore, and verifies a
  missing OCR engine produces an error without changing two fictional fields.
  Synthetic image preparation and a transient Queue frame-read retry are also
  checked; the latter intentionally fails on the unmodified `/app` baseline.
  It does **not** prove OCR accuracy, product mapping, tax/SPP calculations,
  physical capture, phone alerts, or signing.
- The previous recall TODO was an incorrect assumption: recalling the active
  deal archives its latest edits first. Separate tests now cover that behavior
  and restoration after switching between fictional deals.
- With the OCR-enabled preview running, `npm run test:historical-ocr` exercises
  actual local recognition and the existing import handlers with synthetic
  images; see `QUEUE_OCR_REGRESSION.md` for measured results and limitations.
- `python3 -m unittest discover -s tests -v` checks the existing offline Python
  tools; `python3 scripts/check_recovered_syntax.py <html>` parses inline
  JavaScript without executing it.

The owner-downloadable backup is local to this Codespace under
`.vinoryx-private-recovery/VINORYX-private-recovery-backup-20261122.zip`.
Download it through the private VS Code Explorer and keep it in a protected,
independent location; the ZIP is not encrypted. Never commit or publish it.
