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

## OCR

The R5 HTML-only archive lacks the referenced Tesseract runtime. The offline
preview intentionally blocks external access and returns 404 for its library.
PASS: a fictional PNG import displayed the missing-engine warning and left the
fictional customer name and base payment unchanged. No recognition occurred.

BLOCKED: the reported 14,866,915-byte 3440x1440 PNG, the complete v49 source
and runtime are not available. The ten-of-twelve import stall, real screenshot
accuracy, field-by-field wrong-value rate, deal-switch protection, memory and
timings cannot be measured here. Preserve captured quotes and corrections;
do not infer OCR success from this failure-path test.

The supplied penny discrepancy fixture is **not yet tested**: quote $701.93
minus base $620.71 is $81.22, while $31.03 plus $50.18 is $81.21. Preserve
both source values rather than silently reconciling.
