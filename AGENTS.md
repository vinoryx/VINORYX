# VINORYX: AI Collaboration Guardrails

## Identity and source of truth
- VINORYX is an existing Virtual F&I web application. Never rebuild it from scratch, import an old version over a newer version, or assume a recovery export is the authoritative or live source.
- The owner has authorized active local development from the explicitly labeled `R5.10.30-rc.7` recovery baseline while newer authoritative source is unavailable. The untouched export stays in ignored `archives/`; develop only from a separately sanitized copy in `source/`.
- The baseline label identifies the inspected export only, **not** what is live. The source repository/history, production build and current candidate remain unverified. Missing assets or services must be documented, not fabricated.
- Preserve approved work through v48 and any later verified work. Latest approved written requirements prevail only where they conflict with older requests.
- Ordinary reversible local development, tests, branches, commits and pushes of reviewed non-sensitive files to the owner's private recovery repository are authorized; do not ask again for routine approval. Never force-push or overwrite history.
- The owner must explicitly approve merging into a release branch or promoting/deploying to production. Never auto-deploy to the shared site.

## Required safeguards before any AI edit
1. Work in an isolated branch or recoverable copy; record commit, file hashes and test baseline. Use the recovery branch for the labeled baseline and a focused branch per fix.
2. Identify the smallest relevant functions/components and change only those. No framework migration, dependency upgrade, data model rewrite or unrelated styling cleanup.
3. Produce a diff, an explanation of behavioral change, and before/after test results. Push only reviewed, sanitized files to the private repository.
4. Do not overwrite verified customer values, existing accounts, settings or later data. Database rollback must be distinct from code rollback.
5. Never paste real customer screenshots, employee contacts, secrets, live credentials, tokens or unredacted data into third-party AI. Use fictional/redacted data for QA.
6. Stop and label an unverified assertion 'untested'; a visual mockup or simulated event is not a passing production test.

## Functionality never to lose
- Darwin screenshot and clipboard import, Ctrl+V and left-click Paste, OCR, multi-screenshot merge, source/provenance, learned aliases, manual edits, Undo Last Import, duplicate/switch-deal protection.
- Cash/finance/lease numbers, captured versus calculated payment, SPP, tax rules, terms, products, deductibles, mileage, warranties, CPO, AS-IS, save/recall and store ledger.
- Stable product IDs and user-managed package selections; positive, zero and missing prices have distinct meanings. VSC/ESC must not duplicate when aliases appear.
- Approved Group 1 bright/red customer screens, slide sequence/wording, paired arrow reveal behavior, full VSC limits, product cards, customer-window synchronization, bottom-right Zoom camera-safe area.
- Manager one-lane product list, each customer menu package one vertical product lane, Light/Dark control at top, Deal Structure above Vehicle Info and Ready for Next Deal in Go To.
- Queue Alert: watch selected area continuously until deliberate Pause/Stop; panel minimize must not end watcher; alert acknowledgment must not stop later detection. Capture, PC audio and phone delivery are independent. Never claim browser limitations do not exist.
- Site/manager/admin: restrained satin steel, carbon fiber and lightning-blue staff identity; bright customer Group 1 identity. Preserve authorized pilot access and owner's release selector.
- The most recent approved brief retires the unrelated music/desktop transport controls; do not reintroduce them without explicit approval. Keep Queue Alert audible.

## Highest priority test gates
1. Queue continuity across at least two actual selected-area changes, acknowledgment, minimized panel and unfocused view. Mark locked-phone delivery and full-workday tests untested if not physically observed.
2. Reproduce and resolve the 14,866,915-byte 3440x1440 PNG tenth-import stall without data loss. Test 1920x1080, 1140-high, ultrawide, zoomed, compressed, partial and unreadable screenshots.
3. Verify quoted financial fixture: base $620.71, total $701.93, products $927.61 + $1500.00 = $2427.61. Printed product monthlies $31.03 + $50.18 = $81.21, versus $81.22 difference between quoted totals; **preserve the printed quote and flag the discrepancy**.
4. Test screenshot click-to-paste/Ctrl+V/upload; no duplicate import; incomplete deal; recalled deal; Store Ledger; SPP and taxes.
5. Test all products selectable without VIN or screenshot, and each menu package's one-lane no-hidden-products layout at 1920x1080 and 1366x768.
6. Test customer presentation camera clearance, rollouts, Group 1 branding, accessibility and owner auth.

## Performance and packaging
- An inspected export named `VINORYX_R5.10.30-rc.7_connected.zip` contains one approximately 7.04 MB HTML file with many inline scripts/styles and references to `/iphone-app.js` and `/manager-review.js`. That is **static inspection**, not a verified defect, deployed baseline or complete source tree.
- Profile before optimizing. Avoid global refactoring of the single-file app. Consolidate styling or split/lazy-load code only when supported by the actual source architecture and verified to preserve the locked-down work-PC browser experience.
- Collect before/after measurements: source dimensions, OCR accuracy and missed/wrong values, import runtime and memory, UI interaction latency, Queue Alert duration/timing, no-scroll fit, layout screenshots, and accessibility.

## How to report work
Return: exact source commit; affected files; before/after description; test cases with Pass/Fail/Blocked/Untested; measured numbers; outstanding physical-device dependencies; rollback instructions; private preview URL when one exists; and the explicit statement 'Production unchanged' until separately approved and verified.
