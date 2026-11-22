# VINORYX preservation and recovery roadmap

This order is gated by evidence. The owner authorized development from the isolated, sanitized R5.10.30-rc.7 recovery baseline while the latest authoritative source remains unavailable.

1. **Build recovery history:** Keep the original artifacts unchanged, scan the development copy locally, and commit reviewed documentation, tests, and sanitized R5 source to the private recovery branch.
2. **Create a tested checkpoint:** Verify the new Git history bundle and local snapshot restore. Keep off-device protection marked incomplete until a distinct owner-controlled destination is available.
3. **Prioritize small fixes:** Investigate Queue Alert continuity first, then the repeated-import OCR stall, followed by performance and staff-facing usability. Make each change measurable and recoverable.
4. **Recover newer authority when available:** Reconcile any later source tree and release history against this recovery branch. Do not replace verified newer source with the recovery baseline.
5. **Keep privacy boundaries:** Scan intended repository files locally, review licenses and personal data, identify hosting/auth/storage ownership, and keep production records outside Git.
6. **Maintain reproducible tests:** Use fictional data and the supplied acceptance gates. Distinguish actual-device evidence from synthetic evidence and record untested limits.
7. **Release only by approval:** Preview the exact candidate and obtain explicit owner approval before any production change. Preserve production data independently from code rollback.
