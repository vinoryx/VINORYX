# Queue Alert · VINORYX R5.10.28

Queue Alert watches visible changes in a selected area of a shared screen or window. Capture pixels are compared locally, and each detected activity event can use independent PC sound and ntfy phone notifications. The current workflow does not require learning an empty queue, identifying an Accept button, or recognizing a participant.

`dist/` contains the buildless ES module source served by this standalone site. It is synchronized from VINORYX's canonical `protected/queue/` source. The current entry point is `dist/app.mjs`, using `ActivitySession`, `CropEditor`, `AlertDispatcher`, and `MonitorOwner`. Serve the site in an authorized desktop browser context that supports screen sharing and Web Locks. There is no separate application build step.

## Start a shift

1. Click **Choose screen or window** and select the Zoom source in the browser's sharing picker. Keep Queue Alert and its preview outside the area being watched. Watching the monitor's own changing UI can create a feedback loop.
2. Draw a tight rectangle around the queue label, popup, control, or fixed part of the participant area you want to watch. The amber rectangle is a proposed edit; the blue rectangle is the current area. Click **Apply area**. No empty-area learning or calibration step follows.
3. Configure the two outputs independently. **Test PC sound** checks the selected tone and volume. For the phone, keep the existing ntfy topic and use **Send phone test** or **Test in 10 seconds**. Lock the phone and confirm the numbered test only after you actually see and hear it there. Phone confirmation is not a gate on local monitoring.
4. Click **Start watching** once. The control becomes **Pause watching**. Activity events, sound acknowledgement, phone failures, output tests, crop edits, and changes between full and compact views do not turn off the armed session.
5. Keep the source visible and unobstructed, and verify useful changes at your workstation. Use **Compact monitor** to reduce the interface and **Restore** to reopen it. **Pause watching** deliberately pauses detection while retaining capture. **Stop capture** disarms monitoring and ends the shared capture stream.

The **Crop guidance** choices are suggestions for where to place the rectangle. All choices use the same visible-change detector. “Participant area suggestion” does not recognize people or distinguish arrival from movement. “Popup or control suggestion” does not recognize a call or filter unrelated changes. Include a Ready label if you want its changes to alert; exclude it if those changes are distracting. Video motion, clocks, animations, and any other changing pixels inside the area can produce activity events.

## Edit the watch area

The editor stores coordinates in source pixels. **Fit**, **100%**, preview zoom, and panning change the preview, not the underlying watch rectangle. Draw outside the current rectangle to propose a new one; drag inside it to move it; use its corners to resize it. X, Y, Width, and Height can also be entered directly.

With the preview focused, arrow keys move the proposed rectangle by one source pixel, Shift changes that step to ten pixels, and Alt plus arrows resizes it. Enter applies; Escape cancels. **Cancel edit** discards the proposal. **Reset to full source** proposes the full source and still requires **Apply area**. The previous current area continues to be analyzed while a proposal is being edited.

Applying a valid area updates the reference for that area without cancelling armed intent. A different source or changed capture dimensions requires an explicit area confirmation. A saved area is offered only when its stored source dimensions match; choosing it creates a proposal that must be applied. The app does not silently remap a crop to a differently sized source.

## Activity and output behavior

The current runtime compares the source-resolution crop against a retained reference at a nominal 100 ms timer cadence. It evaluates the change before updating that reference, allowing small accumulating changes to become detectable. High, Balanced, and Low sensitivity change the pixel thresholds. Browser scheduling and source-frame availability determine the real sampling cadence; this is not a guaranteed notification latency.

Each significant change receives a stable activity ID and sequence number. The detector has no dependency on audio or notification success. An alert does not need the screen to return to an empty state before a later change can be detected.

PC sound uses one audio context and one active sound source. A real activity tone is bounded to **15 seconds by the audio clock**. **Acknowledge sound** ends the current sound; the watcher remains armed and a later event can ring again. Events arriving during an active ring do not stack additional sound sources. The short sound preview, selected volume, and optional spoken PC phrase are separate controls.

Phone notifications use the existing `ntfy.sh` topic. The activity title and message are configurable, limited to 120 and 500 characters respectively, and control characters are sanitized. Numbered phone tests retain their fixed test wording. Only notification text, the topic, and event metadata are sent; captured images, recordings, and crop pixels are not uploaded.

The output dispatcher tracks PC and phone outcomes separately. Retryable failures can be retried only while the same event is fresh; its ID remains stable. An ambiguous provider response is not automatically replayed because the first request might already have been accepted. An ntfy receipt confirms service acceptance, not appearance or sound on the phone. A later event is independent of an earlier delivery failure.

Native iPhone notifications and Home Screen web push are different routes. A QR/web link alone does not establish a native-app subscription. Verify the exact topic, your chosen route, lock-screen permissions, sound, Focus/Silent settings, and your normal headset/call setup. The page does not verify receipt automatically, select a custom iPhone notification sound, speak from a locked iPhone, or prove an audible interruption during a phone call.

## Session continuity and limits

Armed intent persists within the current loaded page during alerts, crop editing, minimization, output failures, and temporary capture interruptions. Status distinguishes **Watching**, **Armed · confirm watch area**, **Armed · reconnect capture**, capture recovery, and background limitations. An armed status during an interruption does not mean frames are currently being processed.

Use **Pause watching** or **Stop capture** when you intend to stop. A page reload, closed browser, revoked capture permission, or closed source is not an unattended monitoring service. Reconnect and apply a valid area when requested. One monitor owns activity processing per origin/account through Web Locks; if another window owns it, the page explains that state rather than starting a second owner.

Keep the controller or compact monitor visible. Browsers and operating systems can throttle, freeze, discard, or suspend background pages; a sleeping or locked PC cannot be relied on to continue capture. A supported wake lock helps keep the display awake but cannot override system or workplace policy. The local diagnostics report processing counts, frame health, and execution gaps. Activity during a suspension gap is unknown, and restoring the page cannot recover frames that were never sampled.

## Saved settings

The existing origin-local **`queue-alert-topic-v1`** is retained. If no current settings are present, the enabled state and volume from **`queue-alert-ringer-v3`** are read without deleting or overwriting that older key. Current sound, phone, sensitivity, wake, and Light/Dark choices use **`queue-alert-settings-v4`**. Current applied area and source dimensions use **`queue-alert-current-area-v4`**.

Older area keys remain untouched; they are not silently reused as a valid crop for a different source. This release does not reset phone pairing. Changes to the topic require the corresponding subscription change on the phone. Keep the topic private: anyone who knows a public ntfy topic name may be able to read or publish to it.

## Verification

Run:

```sh
node --test tests/*.test.mjs
```

Current-runtime evidence comes from `tests/app-flow.test.mjs`, which evaluates the complete current application through `tests/helpers/queue-runtime.mjs`, `tests/queue-audit.test.mjs`, and the applicable current-runtime cases in `tests/lifecycle.test.mjs`. The runtime harness uses real activity, crop, dispatch, and ownership modules while mocking browser and output boundaries. Chime tests cover waveform bounds, volume, the 15-second cutoff, preview cancellation, later playback, and reuse of one context. Delivery tests cover text limits and sanitization, stable event IDs, receipts, malformed inputs, provider failures, timeout, and the absence of silent transport retries.

The retained detector, rehearsal, normalized-selection, and `WatchSession` tests describe earlier implementations. They remain compatibility evidence for those modules, not proof of the current runtime, a current “Learn empty area” workflow, or semantic call recognition. Legacy notification kinds are likewise labeled as retention coverage in the delivery tests.

Synthetic tests cannot establish physical speaker audibility, actual Zoom layout behavior, browser suspension behavior on a work PC, or locked-phone receipt. Those require the explicit workstation checks described above. See [the corrective notes](docs/QUEUE-CORRECTIVE-2026-11-20.md) for the release scope and evidence boundaries.

The corrective checkout retains the concurrently published Queue v6 history at `a3faf39e8d9edc6b941172c8f8cac5fa54339796`. Its legacy interruption methods remain intact, and applicable lifecycle tests were ported to the current complete application. Late phone responses remain available as outcomes/history but cannot overwrite feedback for a newer event, session, pairing or network context. The reconciled standalone suite passes 96 tests with none skipped; see the corrective notes for the scope and intentional runtime differences.
