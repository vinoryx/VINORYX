# Workflow repairs review — November 20, 2026

**Status:** repair draft with completed visual review, awaiting Christopher's approval. The approved Site version 34 is live. This document uses the owner's America/Chicago date.

Site version 34 was published from source `33bb95ab01f1e2f5054d7c7dbc945cfa860aed1e` as deployment `appgdep_6b00eac8ab14819184790ee3e467b7c6`. Approval of that reviewed version does not authorize publishing these additional repairs. Finish the build and show the actual repaired controller, presentation and menu before requesting approval of this draft.

## Changes in this draft

### Transparent Group 1 artwork

The main presentation logo, customer-menu logo, dealership-name logo under the manufacturer emblem, and preparing-screen logo now remove the source image's white matte through alpha transparency. This replaces the earlier dependence on multiply blending.

The approved logo artwork is retained: its lettering, red **1**, underline and original source bytes are unchanged. Separate black and red coverage masks preserve smooth edges without carrying the white backing into the stainless header. The dark preparing screen uses white lettering and the same red mark. Each projected surface carries the filter it needs.

### Actual left-click screenshot paste

**Paste screenshot** now reads a copied screenshot when clicked. It no longer only displays instructions to press Ctrl+V. The button reads an image representation and passes it through the existing native import queue, preserving VIN extraction, undo and deal processing.

The importer checks that the active deal and Manager document are still the same after asynchronous clipboard operations. A delayed read cannot import into a newly opened or recalled deal. Repeated clicks do not submit duplicate imports. Empty or text-only clipboard contents and denied clipboard permission leave the current customer presentation intact and provide a useful next step. Ctrl+V and Choose file remain available.

### Visible sound controls with an explicit scope

The compact Manager header now includes controls for actual media inside VINORYX: previous, play/pause, next, volume and mute. Playback controls are disabled when there is no applicable media. App media starts muted; live `srcObject` streams and Queue's separate audio runtime are excluded.

**Test deal ring** and **Acknowledge** call the existing Queue PC-ring controls. They do not send a phone test, stop capture, or modify phone pairing. The native ring remains separate from app-media mute.

**Windows mixer** opens Windows' per-app volume settings using `ms-settings:apps-volume`. It is the real route to other applications and System Sounds. Keep Windows master volume and the browser audible for deal alerts, and keep Zoom audible during customer calls.

There is **no native global desktop media bridge** in this build. The webpage cannot send skip/pause commands to arbitrary desktop applications or automatically mute all computer audio except the deal alert. The toolbar and its help text identify that limit; do not describe these changes as restored global computer controls or a completed system-wide silence configuration.

### Official Acura photo first

For the 2020 Acura TLX, the automatic primary image is now Acura Certified's original 1900 × 700 manufacturer photograph, bundled at `public/vehicle-images/acura/2020-tlx/manufacturer-model.jpg`. It was explicitly associated with the model by the [official Acura model page](https://www.acuracertified.com/model-library/vehicle-models/tlx/2020).

This is a full-scene OEM photograph. Its white vehicle does not establish the loaded VIN's paint. Eight existing manual color display choices remain available; attributed stock/model alternatives retain their accurate source labels. Changing the displayed color does not change the deal's recorded paint or create VIN verification.

Acura vehicles outside the bundled catalog can use a bounded exact model/year lookup against the manufacturer's model library. Results must satisfy the documented source and identity checks. Successful lookups are cached; timeouts and malformed or mismatched results use the established fallback behavior without blocking presentation launch.

No `AUTO_DEV_API_KEY` is configured, so exact VIN paint has not been verified through the optional build-data provider. Generic VIN decoding must not be treated as factory paint evidence. See [OEM vehicle image sources](OEM-VEHICLE-IMAGE-SOURCES.md) for image provenance and the VIN-paint rules.

## Preserved behavior

The approved compact controller, right-side customer/vehicle/finance information, centered customer and vehicle header, rounded light presentation and menu, bottom payment panels, mountain scene and lower-right presenter area remain the design baseline. This repair does not replace native product editors, terms or calculations.

Keep the current hosting audience, database, account namespace, saved deals and phone pairing. Do not publish, change access, or restore older data as part of preparing this draft.

## Verification record

- Root's combined targeted suites reported **177 distinct checks passed** across the affected import, logo, projection, media, resolver and hosted-integration behavior.
- The code review found no blocking issue in the inspected Paste safeguards, logo filter, alert/call isolation or integration ordering.
- **Production build is pending** at the time of this document's creation.
- Final browser review confirmed the main and small dealership logos, actual click-paste import reaching the native screenshot identity check, visible Manager sound controls, Queue test/acknowledge actions, the official manufacturer photo, and immediate Black/Auto picture changes without leaving the opening slide. The menu retains its bottom payments and rounded product rows. Review images are in `docs/review-controller-menu/VINORYX_Repair_*.jpg`. A Linux/cloud preview cannot establish actual audibility or Windows desktop playback/mixer settings on the owner's computer.

Publish only after Christopher has seen and approved the completed repair preview.
