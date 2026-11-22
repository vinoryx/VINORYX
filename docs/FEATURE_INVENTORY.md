# VINORYX feature inventory

This is a requirements inventory from the supplied handoff, not proof that any feature is present or currently works in production.

| Area | Preserved requirement | Verification status |
|---|---|---|
| Darwin capture and OCR | Ctrl+V, left-click image paste, upload, multiple resolutions, merge, review, undo, deal-switch safety | Inline OCR code is present in R5 export; behavior and missing integrations unverified |
| Queue Alert | Continue watching after acknowledgement/minimize; distinguish capture, PC audio, and phone delivery | Embedded HTML is present in R5 export; static code only, runtime/device behavior unverified |
| Finance | Preserve quoted source values, taxes, terms, SPP, cash/finance/lease distinctions, and the one-cent fixture discrepancy | Documented; calculations unverified |
| Products and menus | Stable product identity, aliases, package inclusion, zero/missing-price distinctions, one vertical lane | Documented; catalog and rendering unverified |
| Presentation | Approved Group 1 identity, content, paired arrows, sequence, camera-safe area, TV readability | Documented; live/customer build unverified |
| Manager and store ledger | Saved-deal recall, store mappings, controls, themes, product edits | Documented; implementation and persistence unverified |
| Admin and membership | Owner-only controls, invitations, revocation, auditability, version selection | Documented; auth/provider and permissions unverified |
| Phone notifications | Preserve pairing and report actual delivery separately from local detection | Documented; provider and physical delivery unverified |
| Vehicle imagery | Preserve existing assets and distinguish licensed, representative, and fallback images | Documented; asset inventory and licenses unverified |

Use the measurable acceptance gates in `docs/TEST_AND_ACCEPTANCE.md` against the isolated recovery copy. Do not claim a feature is verified from static code, a screenshot, or this handoff.
