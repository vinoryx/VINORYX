# Manager tabs in R5.10.10

The hosted application now opens Manager Controls in a regular browser tab by default. The main VINORYX tab remains the single owner of the current deal, customer presentation and menu. Both surfaces can be used on the same monitor.

## Use

Open Manager Controls from VINORYX. Launch presentation or Show menu brings the customer view forward in Tab mode. Press C in the customer view, outside an editable field, to return to Manager Controls. More > Customer view returns to the current slide or menu without restarting the deck. Native browser tab switching works too.

More > Manager opens in offers Tab and Window. The saved choice applies after closing and reopening Manager, preserving any current unsaved dialog drafts. Keep the main VINORYX tab open. Reloading a blank Manager restores it through the existing initializer; closing/reloading the main app disables the old Manager and explains how to reopen it.

Zoom must share the intended customer tab or customer-only browser window. Sharing an entire monitor or a browser window containing Manager can expose the controls. VINORYX does not control Zoom sharing or detect what Zoom is sharing. Individual-tab availability must be checked in the user's Zoom Contact Center client.

## Implementation scope

The protected R5.10.9 asset, encryption key binding, account storage, membership, presentation templates, logos, product ordering, OCR and payment logic are retained. The hosted composer replaces exactly one Manager opener and appends the Manager tab integration before existing owner additions. Each app instance gets a distinct random Manager target. The opening preference uses the established account-scoped storage adapter; no deal data is copied to another state store.

The existing R5.10.9 HTML download remains a separate prior standalone build. This release updates the website.

## Verification on November 19, 2026

- 14 focused Node VM interaction/lifecycle tests passed.
- 11 hosted composition, role/access, storage and complete-source syntax checks passed, including composition from the saved R5.10.9 standalone source with owner-only integrations removed.
- Production build passed.
- Cloud Chrome with the full composed application and synthetic deal data: Manager tab opened, C returned to it, buyer/finance/product edits updated the original menu, presentation launched to 13 steps, returning to customer view retained step 7, and refreshing Manager restored the same synthetic deal.
- The browser checks use a synthetic local preview of the hosted composition. The user's work PC, live Darwin import and live Zoom Contact Center sharing were not exercised.

The static preview's automatic live-reload injection initially inserted code into HTML strings inside the legacy app. A plain, daemon-managed local fixture server avoided that preview-only corruption; no production code was changed for it.
