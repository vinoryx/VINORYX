# VINORYX R5.10.18 — Group 1 Chevrolet Spring capture fix

Release date: November 19, 2026 (America/Chicago).

## Reported failure and cause

The user's Darwin screenshot correctly supplied **Group 1 Chevrolet Spring**,
but R5.10.17 left Store and Region unconfirmed. The supplied ledger still names
that location **Sterling McCall Chevrolet**, Store **125**, Region **McCall**,
DMS **TX500 / C143091**. Screenshot recognition succeeded; the complete new
name had no verified link to the original ledger name.

The dealership's [official rebrand notice](https://www.group1chevroletspring.com/about-us/group-1-rebrand/)
confirms the name change in September 2025. This evidence is recorded in the
directory and [store-ledger reference](STORE-LEDGER.md).

## Changes

- Both current and original names resolve to the same Store 125. Recognition
  and header search share the per-store aliases.
- The default visible name is **Group 1 Chevrolet Spring**, including the
  controller and dealership label beneath the customer presentation emblem.
- The original ledger name and all region/DMS data remain preserved. The
  private Dealership reference shows the ledger name.
- Older saved deals whose captured name is the current Spring name can resolve
  their missing store/region on load or recall without another screenshot.
- Explicit manager and imported-directory overrides, conflicting-store review
  and conservative OCR corrections remain in place. Brand-only names do not
  automatically select a dealership.
- Alias resolution runs locally from the directory, with no added OCR pass or
  network request during import/search.

## Verification

**152 targeted tests passed, 0 failed, 0 skipped**, using the actual R5.10.9
native source and original uploaded ledger. Coverage includes literal current
name capture through native prepare/commit, old-name lookup, duplicate-alias
ambiguity, conflicting captured store number, saved-deal recovery, imported and
manual overrides, native identity boot, customer branding, product taxes and
existing controller/window behavior.

The actual user-provided Darwin image was imported through **Choose file** in
the composed browser preview. The controller populated the current dealership
name, Store **125**, Region **McCall** without manual selection. Launching the
customer window showed **Group 1 Chevrolet Spring** beneath the manufacturer
emblem. Proof is cropped to the dealership row; customer data is excluded.

![Actual screenshot import resolved the dealership](screenshots/R5.10.18-imported-store.jpg)

The protected native master is unchanged. No slide layout, product, warranty or
tax calculation behavior was changed. The production build and publication are
verified separately through the Sites deployment receipt.

## Loading the correction

Save the active deal, refresh the Manager, and confirm **R5.10.18**. Recalling
the affected saved deal resolves its captured dealership name automatically.
New screenshots also use the corrected mapping.
