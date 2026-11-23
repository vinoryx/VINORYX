# R5.10.12 — Manager is the main screen

## User workflow

VINORYX now opens directly into Manager Controls. The original deal engine and
Manager remain the single source for customer, vehicle, product and payment data.
Pasting an image with Ctrl+V, dropping an image, selecting an image file, or using
Launch presentation opens or reuses a separate customer-only presentation window.
The presentation fills that window without requesting operating-system fullscreen.
The operator can place the customer window on the left of an ultrawide display and
keep the main Manager browser on the right.

Slide navigation and menu updates do not focus the customer window. Explicit
Customer view / Open customer window actions can focus it. Closing and reopening
the customer window preserves the current slide or menu and the Manager's edits.

## Implementation

- Host the existing Manager in the main document's full-viewport iframe, preserving
  the original initialization, controls and one shared deal state.
- Project only the rendered customer viewer into a separately named popup. Strip
  private controls, form fields, scripts, operational notices and individual-price
  review messages. Reconcile changed nodes without restarting unchanged slides.
- Fit slide content to the available customer window. Fit menu cards to the real
  product-list containers, with scrolling confined to that list if still needed.
- Reserve the customer window synchronously on paste/launch. File selection opens
  its native picker first: a popup at the same click consumed Chrome activation
  and prevented the first picker from opening. Attempt the window on actual image
  selection and offer a visible Open customer window recovery button if blocked.
- Hold customer output neutral during import, including the image-decoding gap
  before the native import session starts. Only a successfully committed current
  import can auto-launch. Navigation, Show menu and Open customer window cannot
  reveal an older presentation while that capture is pending.
- Clear the customer projection when a new deal starts or the controller leaves.
  A restored browser page reconnects safely and stays neutral until resumed.

Existing unified vehicle/VIN capture, protection defaults, state tax decisions,
manual overrides, account isolation, membership checks and access policy remain.

## Validation

- 98 passing Node regression checks, including 23 Manager-first workflow tests,
  original Manager compatibility, hosted composition/access checks, product
  defaults, state/product tax rules and unified vehicle flow.
- Compiled the composed executable scripts against the full R5.10.9 protected
  presentation source used by the production loader.
- Tested in actual Chrome using a synthetic Darwin screenshot: main Manager boot,
  first file-picker behavior, Ctrl+V popup reservation and automatic launch,
  purchased VIN/vehicle import, neutral preparation view, slide and menu controls,
  GAP following a 72-month finance edit, window reopening at the current slide,
  manual Launch presentation, and neutralization on New deal.
- Inspected the customer DOM: no private input/select/textarea elements, Manager
  products, controller host, internal review alerts or menu-status instructions.
- Confirmed the controller's active element remains its Manager frame and it does
  not enter browser fullscreen. Visually checked original slides, OEM branding,
  three customer packages and menu fit with five products.

## Practical limits

Browser popup policy still applies. Ctrl+V and Launch presentation worked directly
in the tested Chrome session. A first file upload may require allowing VINORYX
popups once or clicking the visible Open customer window button; import continues
and the prepared deal is retained. Actual Zoom capture and the user's physical
ultrawide layout were not available in this test environment. Browser chrome and
letterboxing depend on window dimensions; the customer page has no private controls.

This release changes the hosted website. Earlier standalone download files remain
labeled with their own release and are not replaced by this deployment.
