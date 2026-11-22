# VINORYX known issues and blockers

## Source recovery blockers

- Authoritative source tree, repository history, release branch, and current candidate are unknown.
- The R5.10.30-rc.7 export is a reference snapshot, not a proven complete source. Its HTML references `/iphone-app.js` and `/manager-review.js`, which are absent from its supplied archive.
- R5.10.30-rc.7, V59.8, and v48/v49 have different version schemes and cannot be ordered reliably from labels alone.
- The documented live and owner-preview URLs returned HTTP 401. Authentication and deployment history are not available in this session.
- No authenticated source for the referenced external scripts has been located.

## Reported product issue

The November 22 handoff reports that a 14,866,915-byte 3440x1440 image stalled as the tenth case in a 12-case Manager sequence; a focused retry reportedly recognized 22/22 fields. The root cause and status in the current build are unverified.

Static inspection of the R5 Queue Alert build (`963010d8e59436d0`) found that acknowledgment stops the current sound only, the frame sampler is scheduled every 100 ms independently of output delivery, and Manager minimize sends a compact-state message without unloading the iframe. A focused development change now rate-limits frame-processing diagnostic entries to an error class (not raw exception text). Static assertions pass; no browser/device reproduction was performed, so the reported stop-after-notification root cause remains unverified.

## Candidate acceptance limits

The V59.8 implementation report labels that candidate DEVELOPMENT ONLY. Native restricted-Windows clipboard/file acceptance, managed-device behavior, production reliability, and deployment-specific checks remain incomplete. Some exact full-window screenshot comparisons were reported as failing.

## Operational unknowns

- Hosting provider, repository origin, authentication and storage providers, and data-retention/restore procedures.
- Independent off-device backup destination.
- Secret, personal-data, customer-data, and asset-license clearance for source exports.

Do not treat these reported issues as independently reproduced in the current session.
