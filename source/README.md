# VINORYX development source

The authoritative/latest production source is still unknown. The owner authorized the supplied R5.10.30-rc.7 export as a **recovery baseline**, not as a claim about the current live application.

Keep the original under ignored `archives/` byte-for-byte unchanged. The sanitized working copy belongs under `source/recovery-baselines/R5.10.30-rc.7/`. It is incomplete as a standalone runtime: the HTML references `/iphone-app.js` and `/manager-review.js`, which were not in the supplied archive. Preserve those interfaces and document the limitation; do not fabricate replacements.

Any extracted components must retain provenance to the exact baseline hash. Tests and changes apply only to the recovery copy until a newer authoritative source is recovered and reconciled. Production remains unchanged.
