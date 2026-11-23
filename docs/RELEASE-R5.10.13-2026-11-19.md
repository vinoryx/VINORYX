# R5.10.13 — Purchased VIN recovery and remembered products

## User workflow

Manager Controls remains the main screen. Pasting, dropping or selecting a
screenshot uses the existing deal-import flow and prepares the separate customer
presentation window. Launch presentation, slide navigation and the customer menu
continue to use the shared deal engine and the Manager-first window arrangement.

VIN recovery now rereads the purchased vehicle's VIN from the original screenshot
pixels when the first positioned read cannot verify it. The captured vehicle uses
one shared set of VIN, year, make, model, miles, in-service date and transaction
date for the Manager, menu and presentation. A readable VIN keeps the existing
fast path; the additional OCR work is limited to an unresolved VIN region.

Remembered product names apply their approved categories on future imports.
VSC, ESC, VSA and recognized service-contract or service-agreement names use the
service-contract category. Customer names are supplied to the overview, menu and
presentation text bindings so the prepared material identifies the buyer.

## Implementation

- Preserve original screenshot pixels for bounded VIN retries. Map the positioned
  OCR coordinates back to that image, align crops to whole pixels, remove colored
  font antialiasing, enlarge by an integer scale and restrict OCR to VIN characters.
- Resolve the purchased vehicle panel separately from trade information. A second
  printed summary VIN is eligible for recovery only when its vehicle context,
  stock suffix and character agreement corroborate the purchased vehicle.
- Keep checksum validation and reject retries that change a clearly read check
  digit. Ambiguous legal characters require a new image reading; the importer
  does not enumerate substitutions to manufacture a passing checksum.
- Load an independent English OCR model from a same-origin asset only if bounded
  retries with the existing worker fail. Cache that worker and allow at most two
  additional small-region reads. Recognition runs in the browser; screenshot
  pixels are not submitted to an external OCR service.
- Run bounded VIN recovery before the full reader counts missing fields. A
  recovered VIN can prevent an unnecessary second full-image pass when the
  product table is present and the remaining omissions are finance-only fields.
  The native missing-field threshold and missing-table retry remain unchanged.
- Cache attempted VIN recovery within the import and discard stale work when the
  deal session changes. Preserve manual values and separate purchased and trade
  identities throughout the shared vehicle workflow.
- Apply approved product name/category mappings before import review. Reuse the
  existing account-scoped browser dictionary, retain current-deal overrides and
  leave ambiguous bundles or uncertain prices in review. Remembering a product
  does not copy a prior customer's price, terms or package selections.
- Supply buyer and co-buyer identity to the original presentation calculations,
  customer text shapes and menu metadata. Refresh name bindings without rebuilding
  the entire slide or restarting its reveal sequence. Contact fields stay private
  in Manager Controls.
- Retain a Launch click while the native slide engine finishes a background
  refresh. Reuse the reserved customer window, keep a finite wait budget and
  cancel an old request when a new deal, screenshot or launch supersedes it.
- Keep the configured product defaults: ResistAll and dent and ding are 60 months
  unless another term is stated; road hazard is five years unless another term is
  stated; GAP follows the finance term; 1Care is $249 for 36 months with unlimited
  miles and three lube, oil and filter plus tire-rotation visits. Preserve the
  capitalized role label, Virtual Finance & Insurance Manager.
- Recognize full state names and punctuated abbreviations for product taxability.
  An exact match to the imported store directory can supply the dealer's state.
  Conflicting or incomplete jurisdiction information remains visible for review.
- Use the approved product classification for state tax rules. Preserve manual
  tax checkbox decisions when a product category is corrected and retain approved
  tax inputs when the same deal acquires its previously missing VIN. A changed
  store clears the prior approved local rate; a genuinely different deal does not
  inherit the previous deal's tax decision.

The original presentation master, Manager-first customer window flow, membership
checks, owner-only tools, account isolation and protected source remain in place.

## Validation

- 192 automated regression checks passed, with zero failures and zero skips,
  using the actual protected R5.10.9 source for native integration coverage.
- Hosted composition checks cover required module arguments, execution order,
  duplicate-integration rejection, role-specific access and executable script
  syntax against the full protected R5.10.9 source.
- The early-recovery integration checks verify that recovery is awaited before
  the missing-field decision. Unresolved recovery, an unavailable recovery hook
  and a missing product table preserve the original full-image retry behavior.
- Replayed the previously failing Ford screenshot in actual Chrome: the purchased
  VIN was captured correctly and all seven shared vehicle fields were populated.
  The Acura screenshot also produced the correct purchased VIN through the fast
  path. Screenshot files, customer identifiers and actual VIN strings are not
  included in this release note or committed as regression fixtures.
- Product and tax regression coverage includes remembered service-contract names,
  ambiguous bundles, retained independent review holds, configured defaults,
  jurisdiction resolution, manual checkbox provenance and same-deal VIN completion.
- Actual Chrome typing through the unified vehicle card saved a model correction
  to the shared backing fields and the rebuilt customer presentation.
- A live co-buyer edit in the embedded Manager updated the existing customer slide
  and menu while retaining slide 2. The welcome slide showed both customer names
  and the capitalized Virtual Finance & Insurance Manager label. The projected
  customer window contained no private inputs, selectors or Manager controls.
- A rapid vehicle-condition edit, Show menu and one Launch click reproduced the
  native busy response in Chrome. The queued request automatically completed
  after the background refresh, and the customer window displayed the current
  personalized welcome slide without a second click.

## Practical limits

OCR still depends on readable source pixels and a resolvable purchased vehicle
context. An unreadable, incomplete or conflicting VIN remains available for review
instead of being silently guessed. The fallback model has a first-use download
cost and must be available from the site's own origin; subsequent uses reuse the
cached worker. A successful fast-path VIN does not load that fallback model.

State product taxability uses maintained, sourced rules with their recorded review
information. This is not a live government-site scrape or a guarantee of automatic
coverage for every state, product, lease or transaction circumstance. Conditional
rules and uncertain jurisdictions require review. Manual tax checkboxes remain
available, and an approved applicable tax rate is still required where relevant.

Browser popup policy and window dimensions still govern the separate customer
window. Actual Zoom capture and the user's physical ultrawide layout were not
available in this test environment. Share the customer presentation window to keep
the Manager's controls private.

This release changes the hosted website. Earlier standalone download files remain
labeled with their own release and are not replaced by this deployment.
