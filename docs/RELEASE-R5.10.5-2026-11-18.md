# R5.10.5 repair · November 18, 2026

WHAT CHANGED

The private VINORYX website and standalone build now use an independent, staff-free store directory at startup. Search by store number, dealership name, or region. Each result shows all three fields. Ira Ford Auburn is store 327, North East; store 125 is Sterling McCall Chevrolet, McCall. The supplied directory contains 145 stores; records whose source regions conflict still require confirmation instead of a guessed region.

Explicit Save deal now persists the full saved deal in this browser for the signed-in account. Saved deals remain after a reload. Unsaved session drafts remain temporary and are labeled as such. Use the recent-deal selector in the workspace or Manager to choose the store/customer when deal numbers repeat. Recall restores the saved customer, VIN vehicle, products, package selections, finance term, and VSC settings, opens the customer menu, and focuses that window.

The waiting workspace now puts dealership search first, import and recall alongside each other on desktop, and stacks them on narrow screens. App and Manager controls use consistent sans-serif typography, readable labels and clearer spacing. The Manager retains the external meeting-window area.

BEFORE YOUR FIRST REFRESH

If an older VINORYX tab still holds a deal, open Manager Controls > Backups and export it BEFORE refreshing or closing that tab. After loading this update, import the private backup through Backups, then use Save deal. The previous hosted build kept saves only in memory. A session already lost without an export cannot be reconstructed by this update.

Use Save deal after reviewing a deal. A session draft is not a durable save. Saved deals are specific to the current browser/profile and account; they do not sync between computers or phones. Clearing browser site data removes those local saves. Keep a private export when transferring or retaining important deals. The website does not upload these customer deal records to a server database.

STORE AND RECALL

For the reported Auburn case, type 327 or Ira Ford Auburn into Find your dealership. Select the result showing North East. Recalling a saved deal applies that deal's own dealership, not the last store used. A saved record whose canonical store identifiers disagree is stopped for review; missing or conflicting directory data is never replaced with a nearby region.

IPHONE ALERTS

Queue Alert remains inside Manager Controls. It already sends the highest ntfy priority. iOS controls sound during calls; a browser notification cannot guarantee that it overrides, ends, or audibly interrupts an active phone call. New in-app guidance explains this and points to Test in 10 seconds while you are on a real call using your usual headset/speaker. A successful send only confirms service acceptance. Keep Ring this PC when a deal appears enabled as the audible backup.

No phone call escalation, paid notification plan, SMS service, Critical Alerts entitlement, or subscription was configured. No notification was sent to a real phone during this release. Billing remains off and the existing owner plus two approved Group 1 viewers remain the only Site audience.

VERIFICATION AND LIMITS

This release passed 116 focused automated checks and a real browser repair scenario against the actual hosted member template with the production integration modules and synthetic account identities. The scenario covered duplicate deal numbers at stores 327 and 125, save/new/recall, browser reload, visible customer menu, VIN identity, 72-month finance term, VSC Wrap, 5 years, 60,000 additional miles, package selections, account-scoped recall, and narrow-layout store search.

The authenticated production page and a physical iPhone call were not tested end to end in this session. Final finance calculations and a full warranty presentation were not certified by the synthetic scenario. Existing pricing and contract eligibility still require the approved dealership system and source agreement.

## Detailed verification

ROOT CAUSES REPRODUCED

1. The sanitized hosted member template contains empty sourceRegions/sourceStores. The previous dealer addon searched that removed source, while the standalone retained the data. Real browser search 125 failed in the R5.10.4 hosted reproduction.
2. The hosted storage adapter kept every saved-deal key in a JavaScript Map. An explicit saved deal could be recalled in the same session but disappeared after a reload. The old recall also left the Manager in front of the opened customer menu.
3. Repeated deal numbers across stores could select the current store silently. Stale saved deal facts could conflict with the canonical saved store.
4. Legacy inline important styles kept some Manager controls at 9–11px. The final scoped style correction preserves readable 14px primary labels, buttons, and the recent-deal selector after recall refresh.

AUTOMATED VERIFICATION: 116 FOCUSED CHECKS PASSED

- Access tests: 39/39, using the real SQLite test path.
- Invitation flow: 7/7.
- Beta policy: 9/9.
- Hosted directory regression tests: 11/11.
- Existing dealership identity tests: 29/29.
- Native hosted recall regression tests: 21/21.

Recall checks include account namespace validation, reload persistence, store-qualified duplicate choice, stale-fact normalization, conflicting canonical identity rejection, drafts versus explicit saves, quota/corruption preservation, failure rollback, product/menu visibility, concurrent import and recall guards, and matching Manager/workspace selectors.

The independent index is an exact staff-free projection of the supplied directory: 145 unique stores, no employee/contact fields. Nineteen original region conflicts remain unresolved for confirmation. Exact imported records and explicit per-deal manual confirmations remain supported.

REAL BROWSER VERIFICATION

Used the actual sanitized hosted template (SHA-256 76a1d52d543bcedf13911587a7598bab8561c30cb435e4e885886c500e54a82a), production route integration functions, and synthetic owner/member namespace inputs in a managed local preview. The QA copy alone escapes two literal closing-body strings inside legacy JavaScript to keep the preview live-reload injector out of those strings; delivered source is unchanged.

Final owner served HTML SHA-256:
dfb14e44bc72ac0128cd8ed8b11224df31b9e4b74cb9335516ae424d9b61d460
Final owner preview SHA-256:
bb31e8cfc86da8841c4f22fc3ee09f782ef044f485a4f3faf25afef45343eeee
Final member served HTML SHA-256:
5898950aa53b65afa58a91ffd92262d42ff0e3dab6c5d88fbc536c3b5325d498
Final member preview SHA-256:
093e1e35fe2cf6c223c02bda94be06bae9b9ed0eb1dabdf0e064a1f7106b82e4

Verified:
- Search 125 returns Sterling McCall Chevrolet / McCall before a deal is loaded.
- Search by 327 or Ira Ford Auburn returns North East; Manager and customer menu use the selected dealership.
- Public NHTSA sample VIN 1HGCM82633A004352 identifies 2003 Honda Accord.
- Fictional Auburn deal saved with term 72 months, VSC 1500, Wrap, 5 years from delivery, 60,000 additional miles; Premium and Preferred selected, Value excluded.
- A second fictional deal at store 125 was saved under the same deal number with a different customer/product. Bare-number recall requests an explicit choice and preserves the current deal.
- Workspace recent selector restores Auburn with its product, term and package selections.
- Saved deals survive multiple browser reloads.
- Manager recent selector restores Auburn and focuses the visible main customer menu.
- A second synthetic account on the same origin has no access to those saved records; recall reports no saved deal.
- Final Manager recent selector remains 14px after the recall module refresh. Header controls fit at a 1363px content width with the two-participant meeting space.
- Narrow preview with a 390px iframe (375px content plus scrollbar) has no horizontal overflow; store 327/name/region are readable.
- Integrated Queue opens in Manager, and iPhone-during-call guidance renders. No real notification or screen capture was initiated.

LIMITS

The encrypted production baseline was not decrypted locally because its runtime key is secret. The browser reproduction used its original sanitized source template and actual production integration modules. Production authentication and platform access rules were preserved; no bypass was used to test the signed-in live page.

The synthetic deal deliberately lacked confirmed original in-service date and odometer, so the full warranty presentation was not verified. Finance term display was verified; final customer payment calculation was not certified. No physical iPhone, live Zoom/Darwin screen, Windows Chrome session, or external phone notification was tested.

ALERT SOURCES

Apple Critical Alerts documentation describes mute/Focus interruption permissions; it does not promise forced termination or audible override of an active phone call:
https://developer.apple.com/documentation/usernotifications/unauthorizationoptions/criticalalert
https://developer.apple.com/library/archive/documentation/Audio/Conceptual/AudioSessionProgrammingGuide/HandlingAudioInterruptions/HandlingAudioInterruptions.html

ntfy priority and phone-call documentation:
https://docs.ntfy.sh/publish/
https://docs.ntfy.sh/releases/
At inspection, ntfy iOS priority-5 Critical Alerts were listed under unreleased iOS 1.8.0. No entitlement, native app change, paid plan, verified phone call target, or call escalation was added.

RELEASE SCOPE

Existing owner/approved-member gates, two-email beta allowlist, invitation redemption policy, billing-off state, VIN/VSC engine bodies, and Queue detection/delivery engine remain unchanged. The Queue addition is explanatory UI only. The embedded Queue original source commit and third-party notices remain preserved.

## Standalone candidate

- HTML: VINORYX_R5.10.5_2026-11-18.html
- Bytes: 8,907,714
- SHA-256: 1b7a8d3e5d8d316376833c9fdb5e9a4a4d2140ec605699c6106e173948816457
- Existing R5.10.3 base is reconstructed byte-for-byte after removing the nine appended addons and reverting two version markers.
- 85 executable inline scripts and the embedded Queue script parse successfully.
- Deployment receipt belongs to Sites and will be recorded in the Current Build page after publication.

