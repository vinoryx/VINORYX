# Queue Alert corrective synchronization — 2026-11-20

## Current workflow

The standalone Queue has been synchronized with the current activity-based VINORYX runtime. Its operating sequence is **Choose screen or window → draw or edit a crop → Apply area → Start watching**. There is no required empty-area learning stage. The current entry point imports `ActivitySession`, `CropEditor`, `AlertDispatcher`, and `MonitorOwner`; earlier detector and `WatchSession` files are retained separately.

The crop-guidance selector supplies placement advice. It does not select a participant-recognition engine, identify Accept buttons, classify calls, or distinguish meaningful queue changes from other movement. All choices monitor visual changes in the current crop. The selected source must exclude Queue Alert and its own preview to prevent the monitor's changing display from becoming its own input.

## Preserved control and session behavior

| Action or event | Current result |
|---|---|
| Start watching | Applies armed intent after a live source and current valid crop are available. |
| Real activity event | Records a new ID/sequence and independently dispatches enabled outputs. Monitoring remains armed. |
| Acknowledge sound | Silences current PC output; future monitoring and alerts remain active. |
| PC or phone test | Exercises that output without counting as real detected activity or ending the watch. |
| Edit proposed crop | Keeps the previous current crop active until Apply. |
| Apply area | Commits source-pixel coordinates and refreshes the detector reference while preserving armed intent. |
| Compact monitor / Restore | Changes the visible interface without recreating the detector or capture stream. |
| Light / Dark | Changes persisted appearance without restarting monitoring. |
| Phone failure or offline state | Updates delivery health separately from detection; fresh explicitly retryable attempts retain the event ID. |
| Capture interruption | Retains armed intent and reports recovery or a need to reconnect/confirm the area. It does not claim frames are arriving. |
| Pause watching | Explicitly pauses detection, silences sound, and releases ownership while retaining the capture stream. |
| Stop capture | Explicitly disarms, cancels pending output, releases ownership, and stops capture tracks. |

Persistence of armed intent concerns the current loaded page. It is not a promise of unattended detection after the browser closes, the page reloads, or the computer suspends. Browser ownership coordination operates per origin/account; it does not establish coordination between unrelated website origins.

## Crop and source integrity

The current editor uses source-pixel coordinates. Preview Fit, 100%, zoom, and pan do not change the meaning of the crop. Current and proposed rectangles remain visibly distinct. Drag, corner resizing, keyboard nudging, direct numeric entry, Apply, Cancel, and Reset are available; Reset remains a proposal until applied.

A new source or changed source dimensions requires explicit confirmation. Saved coordinates are offered only for matching stored dimensions and still require Apply. The active crop is not silently replaced or scaled to a new source. Editing a proposal while armed retains the prior active area.

## Alert transport and sound

Real PC sound is bounded to 15 seconds using the audio clock. The limit does not pause the detector. Later activity can start a new ring, and stale sound-completion callbacks must not cancel a newer source. Tests retain waveform amplitude, burst/silence structure, volume clamping, preview cancellation, fade-out, and one-context checks.

The activity transport's default title is **Queue Alert · Activity detected**, with **The selected Zoom area changed. Check your queue.** as its default message. The application can supply its saved custom wording. Titles and messages have independent 120/500-character limits, control-character sanitation, and nonblank fallbacks. Numbered tests remain distinguishable and use fixed test wording.

A validated activity `eventId` is transmitted as the provider's `sequence_id`. A permitted retry uses the same ID; a later event has a different ID. The low-level send function performs one request per invocation. Provider receipts are returned as `receiptId` along with service acceptance and elapsed time. They do not establish receipt on an iPhone or another phone.

The retained `deal`, `dealReminder`, and `reminder` kinds are compatibility behavior, not evidence that the current activity detector recognizes a deal or waits for an old call-matching state. The current app sends real events through the activity `call` kind and phone checks through `test`.

## Settings and privacy

Existing `queue-alert-topic-v1` pairing is preserved. When current settings are absent, the prior `queue-alert-ringer-v3` enabled state and volume are read; that key is not deleted or rewritten. Current preferences use `queue-alert-settings-v4`, and the applied source-pixel crop with its source dimensions uses `queue-alert-current-area-v4`. Older crop keys remain retained without being treated as automatically valid for the current source.

Frame comparison stays local. No screenshot, recording, or crop-pixel upload is part of detection or diagnostics. Generic configurable notification text, topic, and event metadata go to ntfy. Diagnostic information records local state, timing, and outcomes; it is not screen content or a phone-delivery acknowledgement.

## Verification boundaries

Use `node --test tests/*.test.mjs` for the complete repository suite. `tests/app-flow.test.mjs` evaluates the full current app through `tests/helpers/queue-runtime.mjs`, using real state/crop/dispatch/ownership modules and mocked browser/output boundaries. `tests/queue-audit.test.mjs` adds current-module regressions. The chime and delivery suites validate their production modules directly.

On **2026-11-20 at 20:51 UTC**, the complete standalone suite passed **79 of 79 tests, with none skipped**. The previous app-flow fixtures extracted functions from the old application and therefore did not test the current app. Their eight cases were replaced by sixteen whole-app cases, including source cancellation and staged playback races, stalled capture recovery, capture-policy diagnostics, preserved pairing/settings, source-dimension confirmation, phone-output independence, and the actual same-origin parent/grandparent manager-message path.

| Suite | Tests | Scope |
|---|---:|---|
| `app-flow.test.mjs` | 16 | Current complete application with isolated browser/output boundaries |
| `queue-audit.test.mjs` | 10 | Current activity, delivery dispatch, freshness, cancellation, and crop mathematics |
| `chime.test.mjs` | 1 | Current audio waveform, bounded duration, ownership, and later alerts |
| `delivery.test.mjs` | 11 | Current transport and input handling; two explicitly labeled legacy notification-kind cases |
| `pairing.test.mjs` | 4 | Pairing cleanup and independent QR decoding |
| `detector.test.mjs` | 14 | Retained legacy detector compatibility |
| `rehearsal.test.mjs` | 5 | Retained legacy raster-rehearsal compatibility |
| `selection.test.mjs` | 8 | Retained legacy normalized-selection compatibility |
| `workflow.test.mjs` | 10 | Retained legacy WatchSession compatibility, including slow live capture |

The synchronization check at **20:51:11 UTC** found all **16 canonical Queue files byte-identical** to standalone `dist/`, with no extra files. Its aggregate source SHA-256 was `c10db91182e886dac0dec53cab57bd8ac1f445f18e22bb6ed11646ef5a248589`. This records source parity at that moment; later canonical edits require another sync. Neither the standalone hosting configuration nor its access audience was changed, and no deployment or real notification was performed by this synchronization work.

A CSS-only follow-up at **21:06 UTC** aligns Queue's carbon/titanium/cyan/red Dark palette and silver-white/blue Light palette with the controller. It preserves all 250 non-color geometry declarations, adds no assets or animations, and retains **79/79 passing tests**. All 16 files were again byte-identical at **21:06:17 UTC**, with aggregate SHA-256 `a5bd2da98d4f568af00a25af97ed4f422749528bba8978d709b1f525ea4adf63`. The eight checked normal text/link/primary pairs range from 5.08:1 to 15.71:1; rendered layout, focused/disabled states and final integrated Home appearance remain separate browser checks.

Legacy detector, rehearsal, selection, and `WatchSession` tests are retention coverage. Their passing results do not establish the behavior of `dist/app.mjs`. No current result should be presented as proof of the previous empty-area workflow, continuous ring-until-clear behavior, or semantic recognition.

Workstation validation must still check real source selection, a correctly applied crop, a later activity event after acknowledgement, compact/restore behavior, readable Light/Dark controls, and the user's real sound devices. The phone test requires observation of the current numbered notification on the locked phone using the intended route and normal Focus/call setup. A provider acceptance, successful automated test, or matching topic alone is not phone receipt proof.

Background throttling, capture freezes, page discard, sleep, lock, and workplace restrictions remain browser/system limitations. Armed intent is retained through recoverable interruptions, and the UI reports degraded health and execution gaps. No claim is made that missed frames can be recovered or that a wake lock bypasses those limitations.

## Concurrent Queue v6 reconciliation

The corrective working tree originally started at `cb205bab772488594d71aa30bbab0d93004e0688`. While that work was underway, Queue version 6 was published from `a3faf39e8d9edc6b941172c8f8cac5fa54339796`. The corrective work was preserved in a retained stash and external file backup, the branch fast-forwarded to that published commit, and the corrective changes were reapplied. No concurrent history was replaced and no manual commit or deployment was performed during reconciliation.

| Source | Reconciled outcome |
| --- | --- |
| `dist/app.mjs` | Keeps the current ActivitySession/CropEditor/AlertDispatcher/MonitorOwner application. Ports the applicable stale-response protection so an older phone completion cannot overwrite current feedback after a newer event, session, pairing, route or network transition. New permitted fresh retries use the current attempt context; completed outcomes remain available in history. |
| `dist/detector.mjs` | Retains the published `Gate.interrupt()` addition, preserving a latched event while clearing unobserved partial match/clear timing. This is legacy compatibility code. |
| `dist/watch-session.mjs` | Retains the published `WatchSession.interrupt()` addition and reminder-timing reset. This is legacy compatibility code. |
| `tests/lifecycle.test.mjs` | Ports the previous function-extraction tests to 14 current complete-app cases plus three explicit legacy interruption contracts. Tests use mocked output boundaries and send no real notifications. |

The combined standalone suite passed **96/96**, with **zero skipped**, in **1.165 seconds** after reconciliation. This includes all 79 existing corrective checks and 17 lifecycle checks. The four textual conflicts were resolved in favor of the authorized current application, HTML, README and complete-app fixture, with the applicable concurrent behavior retained as described above.

Intentional current-runtime behavior stays explicit: visible changes do not need an empty-state latch or a two-frame rearm gate; ended capture retains armed intent while requiring source selection and Apply; only still-fresh retryable outputs can retry; execution-gap diagnostics stay local rather than becoming additional automatic outage-phone notifications. The current Home integration, palette, capture geometry and output settings were not redesigned by reconciliation. Main VINORYX must synchronize the three source files listed above and rebuild its embedded Queue before publishing; previous source-parity hashes describe their earlier measurement only.
