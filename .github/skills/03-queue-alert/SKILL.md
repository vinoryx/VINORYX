---
name: 03-queue-alert
description: Fix Queue Alert continuity with measured browser/session tests.
disable-model-invocation: true
---
After exact relevant source is available, reproduce the watcher stopping after an alert. Inspect capture owner, visibility handlers, cooldowns, audio/push failures, timer exits, panel unmount and resource leaks. Repair the smallest actual cause. Test quiet queue, two sequential crop changes, one held change, acknowledgment, minimized panel, lost capture, focused/unfocused, and independent PC/phone failures. Verify later events don't need another Start. Report browser limitations and real locked-phone status honestly. Preserve original queue pairing and data.
