# Queue and OCR regression evidence

2026-11-22, historical R5.10.30-rc.7 offline preview, headless Chromium.
This is not native Site v49. All input is synthetic.

## Queue

PASS: the original embedded monitor used a synthetic 320x240 canvas video
stream, high sensitivity and a 100x100 selected crop. Three 8x8 color changes
were detected, respectively before compact, after compact and sound
acknowledgement, and after restore; the same frame remained active until stop.
Observed elapsed times from changing the canvas to event count update in one
run: **404, 391, 410 ms**. These include browser polling and are not an SLA
or a before/after application performance improvement.

Phone output was disabled to avoid sending notifications. Audible sound, real
screen sharing, physical phone delivery, independent output failures, capture
loss, sleep/background throttling and long-duration continuity are UNTESTED.
The reported stop-after-notification problem was not reproduced or fixed.

Phase 7 identified a separate reproducible failure: a transient canvas read
exception consumes the only fresh frame before sampling succeeds. With no
subsequent capture frame, a pending change is missed. A synthetic manual-frame
test fails on `/app` and passes on `/candidate`, which retries the read without
claiming a new capture frame. Retry state is cleared on pause, arm, stop and
area application. This does not establish that the real-world notification
report has the same cause; device behavior and retry lifecycle under physical
capture remain unverified.

## OCR

The R5 HTML-only archive lacks the referenced Tesseract runtime. The default
offline preview blocks external access and returns 404 for its library.
PASS: a fictional PNG import displayed the missing-engine warning and left the
fictional customer name and base payment unchanged. No recognition occurred.

The historical worker promise clears after a load error; a deal-session queue
serializes imports and uses epochs to invalidate queued work after a deal
switch. These are source observations, not proof of recognition or isolation.
Synthetic blank/text PNGs passed image preparation at 1920x1080, 3440x1440 and
3440x1140, producing 3800x2138, 3800x1591 and 3800x1259 respectively. One
headless run measured 32, 40 and 53 ms for preparation only; these are not OCR
times or an accuracy result.

### Phase 8: local OCR-enabled candidate

The historical implementation requests Tesseract.js 5.1.1, `worker.min.js`,
an automatically chosen core WASM wrapper and `eng.traineddata.gz` from
`/ocr/tesseract-5.1.1/`. It caches one worker/promise, uses English with OEM 1
and initially sets page segmentation 6 and `preserve_interword_spaces=1`;
full-screen recognition uses sparse segmentation 11 with additional passes.
Initialization failure clears the promise. There is no established hard
timeout or recovery proof for a worker that hangs. The separate optional
`/ocr/vin-fast-v1` model remains unavailable.

An opt-in private preview now serves pinned official local packages; it does not
change the export or replace the engine. With a generated 1920x1080 fictional
image, the original misread the adjacent `Term` heading as part of the buyer
and missed the co-buyer. The candidate bounds that specific buyer contamination
and recovers a clearly labeled, high-confidence co-buyer; low-confidence
co-buyer text remains empty. The fixture then read all 15 checked values
(buyer, co-buyer, VIN, year/make/model, term/APR, base and total payment,
product total, two product prices and two printed monthly amounts). This is
one artificial layout, **not an accuracy rate for actual Darwin screenshots**.
Product statuses without explicit evidence stayed `unverified`; a human must
confirm selections.

Eight OCR browser tests passed. They include off-center 3440x1440 PNG and
3440x1140 JPEG at 80% synthetic text scale, a cropped product table, mild
synthetic blur, twelve sequential imports in one session, manual correction
retention, simulated clipboard click/paste/undo and deal switching during OCR.
One twelve-import run took 3,435 ms initially and 2,520–2,972 ms subsequently;
the same worker instance was reused. Approximate renderer JS heap samples
were 29,400,000 bytes after imports 1, 6 and 12; final CDP JS heap was
37,715,980 bytes. These figures do not measure worker/WASM or total process
memory and do not prove absence of leaks. The identical synthetic PNG is not
the reported original 14,866,915-byte fixture; its tenth-import stall remains
unreproduced. Hardware clipboard, actual browser zoom, Windows, work-PC,
physical device and Zoom behavior remain unverified.

The fictional quote preserved base $620.71, total $701.93, product prices
$927.61 and $1,500.00, total $2,427.61 and printed monthlies $31.03 and
$50.18. The quoted difference is $81.22 versus $81.21 in printed rows: one
cent requires review, not adjustment. The test identifies it; an automatic
Manager discrepancy indicator was not yet verified in Phase 8.

### Phase 9: candidate Manager quote review

The candidate retains a separate OCR-captured monthly value per product row.
When both captured base and total payments each have one unambiguous reading,
and every captured product row has a monthly amount, the Manager-only note
compares their difference in integer cents. It does not assert which products
were selected or whether rows, tax or SPP explain the difference. It instructs
the Manager to check Darwin and does not change the quote. Missing or
conflicting readings do not become zero. Historical saved deals without this
new captured-row evidence do not get a fabricated comparison.

PASS: fictional OCR case shows $81.22 versus $81.21 and $0.01; matched,
missing and conflicting readings hide the comparison; manual edits do not
replace captured row evidence. The note disappears on undo and new deal.
Nine OCR browser tests passed, including twelve sequential synthetic
3440x1440 imports: 3,537 ms initially and 2,523–2,985 ms thereafter in one
run. Renderer JS heap samples were approximately 29,400,000 bytes; final CDP
renderer JS heap was 49,347,612 bytes, excluding worker/WASM and total process
memory. These tests do not establish original-fixture stall recovery.

BLOCKED: complete v49 source, original regression image and the specialized VIN
model. Real screenshot accuracy, duplicate protection, actual zoom and full
presentation/financial/signing acceptance are not established. Do not infer a
fix for the reported production stall from synthetic tests.

### Phase 10: historical Manager verification

The starting commit `0e6be2c44d1c41ca245bc6839911392d4f61bed7` passed
all 36 existing OCR tests together. On the follow-up candidate, 37 OCR tests
passed, including a real Manager file-control upload and a strict test that
holds all prices when the next column is unrecognized. Two later Manager/undo
assertions passed in focused tests; the subsequent full rerun was stopped when
production readiness became the priority, and is not counted as a pass.
Sixteen default-offline Manager, presentation and Queue tests passed. These tests run against the
incomplete historical R5.10.30-rc.7 export, not native Site v49.

One synthetic seven-layout matrix checked nine financial/vehicle facts and
seven row prices at each of 1920x1152, 1920x1080, 3440x1440, 3440x1140
JPEG, 2560x1440, 1600x900 and 1366x768: **112/112 expected values**, zero
wrong accepted values and zero missing expected values for this constructed
fixture. The images use scaled text and offsets; they do not prove behavior
under actual browser zoom or varied real Darwin layouts. The matrix invokes the
shared import function, while a separate 1920x1152 test uses Manager's file
control and checks the rendered controls.

The Manager test captured $779.82 base, $941.78 total, 72 months, 8.99% APR,
$12,000 down, 2026 Ram 1500 and row prices $5,160, $2,690, $1,424 and
$1,500. The separately displayed $8,954 total is not reconciled against
offered rows. Their Darwin statuses are unverified, even though candidate
Premium package checkboxes are preselected. The Manager-only total indicator
explicitly calls for inclusion verification, hides for a missing total,
displays $0 when present, and clears on undo or new deal. No quote is
replaced by the separately labeled package estimate.

An earlier follow-up run measured 4,463–6,216 ms per combined-fixture import
including worker initialization. Twelve same-session synthetic ultrawide
imports reused one worker: 3,299 ms initially and 2,511–2,985 ms thereafter.
Renderer JS heap does not include worker/WASM or total memory. Tests cover a
same-VIN continuation, repeated identical image content, manual correction
retention, simulated paste and delayed-import deal switching. They do not
establish safe different-deal screenshot replacement or isolation of an open
customer presentation during an uncommitted import.

Port 4173 was found public at the start of this verification and immediately
restored to private before browser tests; exposure duration and access are
unknown. The screenshot comparisons contain fictional data and remain private
session artifacts. Real Darwin accuracy, the original large PNG regression,
physical clipboard/devices, actual inclusion decisions and native v49 source
remain unverified.
