# VINORYX header and store-capture review

## Review state

This prepared update addresses Christopher's request to remove the music and
desktop controls, simplify the top, and restore the store name, number and region
after a screenshot is captured. It includes the previously saved iPhone work
from Site version 39. It has not been deployed. The last approved release in
this conversation is Site version 38.

The self-contained `preview/VINORYX_Header_Capture_Preview.html` provides a
review of the header using the current Manager markup and styling with synthetic
data. It is a review document, not a screenshot of the live site or proof of a
successful browser upload. The owner instructions in `AGENTS.md` require review
and explicit approval before publication.

## Cleaner top controls

- The music, app playback, volume, mute, Windows mixer and desktop-audio help
  controls are removed. The retired extension installs no media listeners,
  observers, timers or mute behavior, and neither hosted role loads it.
- The primary action row keeps **New deal**, **Paste screenshot**, **Choose file**,
  **Launch presentation**, **Show menu** and **More**. Store identity and the
  picture-color strip remain visible.
- **Undo import**, **Fit TV**, **Meeting window** and **Appearance** move into
  **More**. Their original controls, listeners and settings are retained. The
  header no longer reserves empty grid columns for these moved controls.
- Queue keeps its own existing alert controls. Presentation, menu, financial
  calculations, saved deals, people/access and the presenter area follow their
  existing behavior. The pending phone layout and installation features remain.

## Why capture lost the store

The ledger itself remains present, with all 145 unique stores. The defect was in
reading and retaining the dealership header:

1. A large **FI DASHBOARD** title could sit above a much smaller dealership name
   wrapped over two or three lines. The old joining rule used the title's height
   and rejected the closer-spaced name lines. The repair uses the name lines'
   own text-box heights and alignment, with unrelated rows and columns acting
   as barriers.
2. The native reader supports OCR results containing whole-line boxes instead
   of individual words. A whole **FI DASHBOARD** box was not recognized by the
   old exact-word anchor. That supported format now resolves the header.
3. A screenshot with conflicting store number/name could initially be marked
   unresolved, then incorrectly select a name match during preparation. The
   conflict now survives the entire import and remains available for review.

The canonical ledger fills all three Manager fields after a unique match:

| Captured dealership | Store number | Manager store name | Region |
| --- | --- | --- | --- |
| Lexus Southwest Houston | 102 | Sterling McCall Lexus | McCall |
| Group 1 Chevrolet Spring | 125 | Group 1 Chevrolet Spring | McCall |
| Ira Ford Auburn | 327 | Ira Ford Auburn | North East |

Existing aliases, manual overrides, new-deal resets and stale-import protection
remain active. Stores **202**, **209** and **403** have no confirmed region in
the supplied ledger. Their number and name can populate, while the region field
shows **Not confirmed** and the existing **Region needs confirmation** status.
No region has been guessed.

## Verification and limits

- The production build completed successfully.
- All **113 affected checks** passed after updating two obsolete tests that
  still required the removed audio integration. This covers hosted owner/member
  composition, iPhone metadata/controller behavior, header/appearance behavior,
  retired audio, store workflow, the canonical ledger and Queue compatibility.
- **12** of those checks execute the actual protected R5.10.9 OCR normalization,
  grouping, parser wrapper, V59 reader, native prepare/merge/commit, core-field
  allowlist and patched dealer identity. They cover smaller two- and three-line
  names at 0.5×, 1× and 2× scale, whole-line OCR fallback, stores 102/125/327 and
  conflicting 103/102 evidence remaining unresolved through final commit.
- The Manager workflow checks assert the displayed values of the store-number,
  store-search/name and region inputs after capture and commit. Repeated render,
  keyboard focus, manual changes, missing regions and expired imports are also
  covered. Layout tests use the actual native Manager template.

OCR responses in these tests are synthetic. Unrelated finance, product, VIN/OEM
and vehicle-application helpers are controlled test dependencies. No new user
screenshot was available in this request. These checks establish the repaired
import paths, not the accuracy of OCR on every image.

Browser visual/upload checks and physical iPhone checks remain unverified under
the existing browser restriction. No alternative browser or access workaround
was used. The review preview is provided with that limitation stated explicitly.

## Source references

- Canonical store data and provenance: `lib/store-directory.js`,
  `docs/STORE-LEDGER.md`.
- Capture repair: `lib/dealership-workflow.js`; executable regressions in
  `tests/dealership-workflow.test.mjs` and
  `tests/dealership-capture-native.test.mjs`.
- Header controls: `lib/manager-layout.js`, `lib/workspace-theme.js`,
  `lib/hosted-program.mjs` and `app/[[...page]]/route.ts`.
- Pending phone features and their limits: `docs/IPHONE_APP_REVIEW_2026-11-20.md`.
