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

The R5 HTML-only archive lacks the referenced Tesseract runtime. The offline
preview intentionally blocks external access and returns 404 for its library.
PASS: a fictional PNG import displayed the missing-engine warning and left the
fictional customer name and base payment unchanged. No recognition occurred.

The historical worker promise clears after a load error; a deal-session queue
serializes imports and uses epochs to invalidate queued work after a deal
switch. These are source observations, not proof of recognition or isolation.
Synthetic blank/text PNGs passed image preparation at 1920x1080, 3440x1440 and
3440x1140, producing 3800x2138, 3800x1591 and 3800x1259 respectively. One
headless run measured 32, 40 and 53 ms for preparation only; these are not OCR
times or an accuracy result.

BLOCKED: the reported 14,866,915-byte 3440x1440 PNG, the complete v49 source
and runtime are not available. The reported tenth-import stall, real screenshot
accuracy, field-by-field wrong-value rate, deal-switch protection, memory and
timings cannot be measured here. Preserve captured quotes and corrections;
do not infer OCR success from this failure-path test.

The supplied penny discrepancy fixture is **not yet tested**: quote $701.93
minus base $620.71 is $81.22, while $31.03 plus $50.18 is $81.21. Preserve
both source values rather than silently reconciling.
