---
name: 06-review-release
description: Verify PR tests and release identity before owner approval.
disable-model-invocation: true
---
Review current PR commit/tree. Run deterministic regression tests and scripts/preflight.py on staged changes or repo snapshot. Report pass/fail/blocked/untested for finance, OCR, Queue Alert, presentation, admin/auth, store ledger, accessibility, security and platform support. Generate build manifest and changelog. No production deployment; owner must approve candidate and verify the exact live release after authorized promotion.
