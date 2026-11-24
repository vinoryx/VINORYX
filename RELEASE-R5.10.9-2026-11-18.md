# VINORYX R5.10.9 · November 18, 2026

## Source

- R5.10.8 remains the baseline; the R5.10.4 rollback was cancelled before publication.
- Standalone source commit: `34f945ef9fab7c2833209a506e2ea703f9a1a5d2`.
- Standalone SHA-256: `dfba243e59ae16cc9a184757f5c54e5be96d18e732627365f1be30741d5c7704`.
- Hosted member-base SHA-256: `7ff3d1757e4fc6705d93ed1522119f6d313b4da91b3d98cf5d26e7cf948c0f80`.
- Member base excludes exactly the two owner Queue integrations. Existing role composition and account-scoped storage remain unchanged.
- New sealed base uses `PROGRAM_R5109_KEY`. Older sealed assets and keys remain available for rollback.

## Changes

Editable canonical VIN, draft isolation, unknown-make recovery, no-master vehicle editing, and VIN-scoped capture/save/recall/live updates. Used factory coverage survives an independent AS-IS sale flag; CPO retains its own presentation without fabricated limits; new-vehicle full factory limits are preserved. Aston Martin unlimited factory mileage uses the existing primary policy reference. The presentation emblem is restored before first render at its original R4 geometry. Product-card copy is centered and the covered-parts/labor line is lowered seven SVG units.

## Verification

Actual-source capture ingestion, VIN form events and legacy buttons, unknown-make master loading, save/recall, stale async isolation, factory/CPO calculator and presentation routing, OEM unlimited handling, full launch, original emblem assets and first-slide rendering, optional 1Care/customer menu, full hosted script parsing, owner/member composition, account storage, and admin hub/backend tests passed. Hosted run: 27 test entries passed, including nine backend scenarios.

The sealed asset decrypts byte-for-byte to the member base. A new live-browser visual check was unavailable because this session's browser-access restriction was preserved.

## Retained behavior

No changes to membership policy, audience, invitation permissions, Queue Alert, finance calculations, product pricing, package selections, or original emblem artwork. Explicit saved no-factory choices remain authoritative and can be changed with the existing factory selector.
