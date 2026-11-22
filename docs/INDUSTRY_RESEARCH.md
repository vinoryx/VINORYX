# Industry research: opportunities for VINORYX

Reviewed 2026-11-22. These are proposed enhancements, not claims about existing
VINORYX capabilities. Compare each proposal with the exact recovered source
before implementation; retain existing behavior and the approved Group 1
customer presentation. Do not copy competitors' visual assets or text.

## Official sources

| Company | Evidence and applicable idea |
|---|---|
| [Apple](https://www.apple.com/shop/personal-setup) | Personal Setup offers one-to-one remote specialist sessions and a personalized invitation. Consider a deal-specific meeting readiness summary with a named contact. |
| [Porsche](https://www.porsche.com/usa/) | Model prices are accompanied by an explicit exclusions disclaimer and unavailable models are labeled. In VINORYX, identify quote versus estimate and show relevant inclusions and exclusions rather than an unexplained amount. |
| [Bugatti](https://newsroom.bugatti.com/en/press-releases/bugatti-sur-mesure-official-customization-program) | Its 2021 customization announcement describes one-to-one guidance from concept to handover. Consider a consistent named handoff owner and tailored customer context; do not copy its look. |
| [CarMax](https://www.carmax.com/buying-online) | Its page description offers online paperwork with assistance. Consider a clear assistance route at the signing handoff. Only the page metadata was accessible in this review. |
| [Carvana](https://www.carvana.com/help/purchasing-a-car/how-does-carvanas-purchase-process-work/) | Search snippets of its official help page describe document upload followed by verification. Consider an explicit review state before a deal advances. The page returned 403 when fetched; reconfirm details before relying on them. |
| [Dealertrack](https://www.dealertrack.app.coxautoinc.com/) | Search snippets describe connected finance and contracting workflows; the page redirected to login during review. Consider a single deal readiness view without assuming any particular integration is available. Verify vendor details before choosing an integration. |
| [Darwin / J.D. Power F&I Menu](https://www.jdpower.com/business/boost-fi-performance-with-smarter-data-driven-selling/) | An official J.D. Power search snippet describes consistent, transparent and personalized menu presentations. The page returned 403; the snippet did not establish OCR capabilities. OCR ideas below are VINORYX proposals, not vendor claims. |
| [MenuMetric](https://www.menumetric.com/solutions/customer-profiles) | Customer Profile uses configurable interview questions and can be sent before an appointment. Consider an optional needs questionnaire with a manager override. |
| [JM&A Group](https://www.jmagroup.com/) | Its official site emphasizes tailored F&I, accountability and compliance practices. Consider an access-controlled history of review and selection changes; legal requirements must be assessed separately. |

## Candidate improvements and acceptance checks

These are research-informed candidates, not implemented application features.
Use fictional data, preserve the current flows, and establish before/after
measurements on the verified build.

1. **Queue Alert:** Add visible watch health and last successful capture status;
   distinguish paused, capture lost and active. Verify multiple alerts,
   minimize/restore, acknowledgement, and independent PC/phone behavior without
   disrupting continuous monitoring.
2. **Darwin OCR:** Show field-level source and review state, keeping uncertain
   values editable and uncommitted. Measure per-image time and field accuracy,
   including the reported tenth-import stall; verify deal-switch and duplicate
   safeguards. Never infer that a synthetic test proves real Darwin accuracy.
3. **Zoom presentation:** Use an optional pre-call needs summary and named
   contact, without exposing other deal data. Test missing details, manual
   overrides, and camera-safe layout; keep the Group 1 deck unchanged.
4. **Package comparisons:** Align Premium/Preferred/Value terms, prices,
   coverage and exclusions; show unavailable or missing distinctly from zero.
   Verify each product identity, selected state and existing reveal sequence.
5. **Manager controls:** Add an at-a-glance review/next-action status if absent,
   retaining existing product lanes and light/dark switch. Measure clicks and
   keyboard navigation for a fictional deal; check mobile layout.
6. **Financial accuracy:** Preserve original quoted amounts alongside estimates,
   label tax/fee inclusions, and flag discrepancies rather than rounding them
   away. Test the penny-discrepancy fixture in the regression matrix, plus
   zero, missing and manual corrections.
7. **Digital signing:** Show readiness, missing prerequisites and a clear
   human-assistance handoff without claiming a signing provider exists. Test
   retry and interruption behavior after the actual integration is identified;
   do not store signed documents or customer details in test fixtures.
8. **Website and admin:** Apply restrained hierarchy and readable controls to
   the existing steel/titanium/carbon/lightning-blue staff theme. Verify
   accessibility, mobile widths and server-enforced authorization. The bright
   Group 1 customer view remains independent and unchanged.
