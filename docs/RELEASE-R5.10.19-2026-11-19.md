# VINORYX R5.10.19 — readable, responsive store lookup

Release date: November 19, 2026 (America/Chicago).

## Cause

The store picker inherited native header rules that fixed every button to a
32-pixel height, including a 32-pixel maximum. Its two lines of dealership
information could not fit, so the DMS text overlapped the next result. Native
meeting-layout grid rules also overrode the lookup's intended header spacing.

## Changes

- The results panel now sits outside the compact header's button styling and
  anchors to the search input within the Manager viewport.
- Each result has a clear store-number badge, dealership name and readable
  region/DMS details. Rows have enough height for their content, with a separate
  scrolling results area and visible keyboard guidance.
- The dealership field and adjacent store controls use the intended compact
  header layout.
- Arrow keys navigate results while focus remains in the search field. Enter
  selects an active, exact or sole match. Escape restores the current dealership;
  Tab closes the picker and continues ordinary keyboard navigation.
- Typing an ambiguous query does not change the current deal. Screenshot-import
  and stale-deal guards remain active for keyboard and mouse selection.
- Cached directory normalization avoids repeated work for unchanged data.
  Imported names, regions and IDs edited in place invalidate the cache.

## Verification

**167 targeted tests passed, 0 failed, 0 skipped.** The workflow tests use the
actual native program and cover the verified Spring alias, screenshot import,
saved-deal recovery, manual/imported overrides, keyboard selection, dismissal,
empty/busy results, stale deal state and directory-cache invalidation.

Browser checks at **1720 × 1272 CSS pixels** confirmed:

- Result rows measure 64 pixels and contain their text without overlap.
- The 540-pixel results panel stays inside the controller viewport.
- Keyboard selection fills **125 / Group 1 Chevrolet Spring / McCall**.
- Escape and Tab restore the current dealership name.
- Mouse selection of Store 124 fills the correct dealership fields.

A second check at **1363 × 936 CSS pixels** confirmed that the popup stays
inside the viewport and every row contains its text. Arrow Up reached the last
result and scrolled only the results list; the document scroll position stayed
at zero.

## Preserved behavior

The customer presentation, product controls, dealership mappings and protected
native master are preserved. This release changes the private Manager lookup
and its interaction behavior.

Save the active deal, refresh Manager Controls and confirm **R5.10.19**.
