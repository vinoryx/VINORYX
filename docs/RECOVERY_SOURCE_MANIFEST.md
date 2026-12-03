# VINORYX | Actual recovered source and provenance

The November inventory below is historical. The current verified V49 source and Owner Manager fixture are in the [native recovery archive](SOURCE_RECOVERY_V49.md).

| Artifact | Evidence | Status |
| --- | --- | --- |
| `VINORYX_R5.10.30-rc.7_connected.html` | Original owner-supplied ZIP; SHA-256 in package manifest; ~7.04 MB | **Actual HTML bytes recovered**, but incomplete externally linked assets; not proved v49 |
| `VINORYX_R5.10.30-rc.7_connected.zip` | Owner original upload | **Preserved** |
| `VINORYX_v42_Review.zip` | Saved Library archive, includes R5.10.30-rc.1 connected HTML and test artifacts | **Preserved historical reference** |
| `Current Build.md` | Saved VINORYX Space source history | **Documented source**, not native source tree |
| ChatGPT Site v49 | Commit `0c60c24d0c31c2ddde57b4d601d0e02639496a2a`, private candidate in 2026-11-22 handoff | **NOT RECOVERED** |
| ChatGPT Site v48 | Commit `63a2dad884d00bd0ca07aea0c12a11f7211864e4`, shared release in handoff | **NOT RECOVERED** |

Known R5.10.30-rc.7 external dependencies: `/iphone-app.js?v=20261122-install-2`, `/manager-review.js`, `/iphone-app.css?v=20261120-iphone-1`, `/manifest.webmanifest`, `/icons/vinoryx-180.png`, and the separately loaded `/ocr/tesseract-5.1.1/` library, worker, core and language assets (plus `/ocr/vin-fast-v1` language data). The supplied R5 ZIP contains only the HTML; the offline server returns 404 for the OCR library. Need auth, storage, integration configuration, and original Git history separately.

The previously reported 655 v49 passing tests are from earlier saved release notes; not rerun in this recovery session. The 14,866,915-byte 3440×1440 PNG sequential OCR timeout remains an open defect.

Do not conflate app number `R5.10.x`, chronological native Site revision `v49`, a source commit, and a downloaded HTML title. Compare actual SHA-256 and source trees.
