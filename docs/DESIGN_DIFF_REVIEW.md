# Design comparison status

> This November handoff records the source and checks available at the time. Restore the verified V49 and V150 applications and both native QA fixtures using the [current recovery guide](SOURCE_RECOVERY_V49.md).

2026-11-22. The supplied owner concept and five rendered screenshots are
proposals, not the original application. The separate `/concept` preview
includes website, Manager, opening and coverage slides, menu, Queue, admin and
OCR tabs; its controls are demonstrative only.

| Surface | Actual before / after | Proposed direction |
|---|---|---|
| Historical Manager | `/candidate` applies Manager-only product-name typography and lane spacing to a generated copy. At 1440x900 the name font measured 13 to 14 px and lane gap 2 to 3 px; row height stayed 30 px. Private `manager-before.png` and `manager-after.png` use the same fictional deal and viewport. Product controls remained in one lane at 1440, 1024 and 768 px in headless checks. | Review readability and device layouts before considering a port. |
| Manager quote review | `/app` versus `/candidate`, same synthetic image and 1440x900 viewport: the latter displays the captured one-cent difference in the Manager header. Screenshots are private session artifacts `quote-before.png` and `quote-after.png`; the original also misreads the adjacent buyer label, corrected by the prior candidate. | Validate layout and quote semantics on real Darwin and work-PC displays. |
| Historical Queue | Candidate includes a tested frame-read retry; no Queue styling changed. | Validate real capture and output devices. |
| Historical Group 1 slides and menu | No candidate-specific content, animation or layout changes. | Consider legibility only after matching slide/reveal states and preserving approved content and camera-safe area. |
| Website and admin | No verified v49 baseline or change. | Consider restrained steel, titanium, carbon and lightning blue without copying proprietary designs. |

**BLOCKED:** same-dimension, same-state before/after screenshots of a modified
v49 build do not exist. The historical
`/app` and illustrative `/concept` differ in source and purpose and are not
valid before/after evidence.

The exact mountain asset remains missing: the preview returns a descriptive
404 rather than a replacement. No restored-mountain before/after exists.
