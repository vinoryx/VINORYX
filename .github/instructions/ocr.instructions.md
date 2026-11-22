---
applyTo: "**/*ocr*,**/*capture*,**/*clipboard*,**/*import*"
---
# VINORYX OCR reliability
Keep original image dimensions; heading/relative-layout detection instead of fixed monitor coordinates; no fabricated values; unknown values remain empty for manual review. Guard same-deal merges, duplicate screenshots, asynchronous result after deal switch, undo and original source provenance. Test 1920x1080, 3440x1440, 3440x1140, browser zoom, off-center capture, JPEG, crops, blur, and repeated imports in a single Manager session. Reproduce known 14,866,915-byte PNG tenth-import stall. Synthetic fixtures do not prove hardware clipboard or real Darwin accuracy.
