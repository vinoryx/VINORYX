# VINORYX Test Gates and Evidence

No green checkmark because a button renders. Tests must exercise the actual application build and show Pass, Fail, Blocked or Untested. Distinguish synthetic data, mocked browser events, real copied screenshots, PC sound and an actual locked iPhone.

The local source-level guard is `tests\Test-QueueAlertLifecycle.ps1`. It verifies the recovery HTML hash, embedded-source round trip, acknowledgment separation, continued frame sampling, and minimize-without-unload structure. It is a static regression check only; it does not simulate browser capture, timers, audio, phone delivery, or device behavior.

| Area | Acceptance requirement | Evidence |
|---|---|---|
| Queue Alert | Start once; multiple distinct changes; acknowledge; minimize; change theme; continue watching; deliberate stop | Event log, wall-clock duration, actual screen-capture source and browser visibility |
| Queue outputs | PC sound, phone transport and detection do not stop each other when one fails | Real PC audio, provider acceptance and actual phone arrival recorded separately |
| OCR | Same fictional deal at 1920x1080, 3440x1440, 1140-high; zoom, off-center, JPEG, crop, unreadable | Every visible field expected/observed; wrong accepted vs missed; timing/memory |
| Repeat OCR | Reproduce the 14,866,915-byte 3440x1440 10th-of-12 import stall | Full open-manager test plus isolated runs, no previous data loss |
| Clipboard | Real left-click image clipboard read; Ctrl+V; upload; denial; double-click; Undo; switching deals during import | One import per action, correct session and deal |
| Finance | $620.71 base/$701.93 total/$2427.61 products, printed $31.03+$50.18 and 1c difference | Source quotes preserved, discrepancy flagged |
| Products | Catalog works without OCR/VIN; VSC aliases do not duplicate; $0/missing/positive distinct | Record comparison and package sync |
| Menu | Each Premium/Preferred/Value package exactly one vertical product lane; selected items, payment and disclosure visible | 1920x1080 and 1366x768 screenshots, actual content viewport |
| Presentation | Slide order, paired arrows, Group 1 logo, full VSC term, OEM fallback, camera-safe area | Side-by-side screenshots, real customer window |
| Auth/admin | Only owner can release; existing members and invites work; suspension blocks server reads | Authenticated permission test, no real coworker actions |
| Privacy | No private customer/staff files in website bundle or Git, no secrets in commits | Scans, deployment asset inspection |

## Required combined fictional workflow

Recall saved deal → click screenshot Paste → review recognized/missing fields → add OCR-missed product → verify menu/slides → start Queue Alert → minimize → change controller theme and edit product → receive/acknowledge two actual changes → restore SAME watcher → continue presentation → save deal. Any unavailable physical PC/Zoom/iPhone/TV test remains explicitly **Untested**.

## Priorities

1. Prove authoritative current source, complete source/archive/backup.
2. Queue Alert continuity and honest browser lifecycle.
3. Repeat-import stall + resolution-independent OCR.
4. Payment/product/clipboard data integrity.
5. One-lane usability, theme, Group 1 TV layout.
6. Admin, website, directory, verified integrations and accessibility.

No destructive tests against real people, live customer data or the production account store.
