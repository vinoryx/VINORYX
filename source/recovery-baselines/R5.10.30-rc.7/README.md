# R5.10.30-rc.7 recovery baseline

This directory is a development copy of the user-supplied export, not the latest-source claim or a verified production build. The untouched original remains under ignored `archives/`.

- Original HTML SHA-256: `9a2a09c1abb844476f2673585ece8480fa5b54d943b323948c580fcd6d0f83db`
- Original source ZIP SHA-256: `2f3d845a722f2efafb1272fed9c53fb1ef6de261eebc58864318a71aa169607a`
- The development copy's three owner-preview base/link references use the reserved `example.invalid` host to prevent accidental access to the private preview. The archived original is unchanged.
- External references absent from the source ZIP: `/iphone-app.js?v=20261122-install-2`, `/manager-review.js`
- Queue Alert is embedded as base64 in the HTML. `queue-alert.html` is extracted from that payload for focused review and edits.
- The first focused Queue Alert change records the exception class for frame-processing failures at most once every five seconds; it does not log raw messages/stacks or change watcher state. The original component hash is recorded separately in `docs/SOURCE_INTEGRITY.json`.
- `scripts/Sync-Embedded-QueueAlert.ps1` extracts the component and generates a separate `*_queue-dev.html`; it does not edit the archived original or the baseline development HTML. The current generated build is checked in and hash-recorded.

The embedded Queue Alert build is `963010d8e59436d0`. Static checks are in `tests/Test-QueueAlertLifecycle.ps1`. Passing those checks does not prove browser capture, audio, phone delivery, background scheduling, or physical-device behavior.
