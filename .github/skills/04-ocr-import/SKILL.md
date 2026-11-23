---
name: 04-ocr-import
description: Improve Darwin screenshot OCR without changing verified financial data.
disable-model-invocation: true
---
After exact relevant source is available, reproduce the 14,866,915-byte 3440x1440 PNG tenth-import stall. Log stage timing, OCR worker lifetime, image decoding, memory release and deal switch/race. Test 1920x1080, 3440x1440, 3440x1140, browser zoom, cropped finance/product table, compression and unreadable blur. For each visible field report correct, missed, wrongly accepted and source. Preserve original quote, manual corrections, undo, stable product IDs, $0/missing distinction and file/clipboard paths. Do not replace engine solely to refactor.
