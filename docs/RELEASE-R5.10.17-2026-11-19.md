# VINORYX R5.10.17 — supplied store ledger reconciliation

Release date: November 19, 2026 (America/Chicago).

## Result

Reconciled the Group 1 directory with the user's supplied `Pasted markdown(3).md`
ledger. All **145 store numbers and names** already matched. The source resolves
**16 previously unresolved regions**, giving **142 confirmed regions** and
**3 source blanks**. The full source, field meanings, group counts and all 16
recovered assignments are recorded in [STORE-LEDGER.md](STORE-LEDGER.md).

The two store lists in the attachment use different sort orders. Their entries
were joined by store number, rather than by physical table row. Staff columns
are excluded from the application directory.

## Controller behavior

- Screenshot dealership-name recovery and native saved-deal resolution use the
  reconciled directory. Older nonmanual blank/conflict identities acquire the
  newly confirmed region on resolution.
- Search accepts store number, dealership name, region, source ledger code,
  DMS group code or DMS account. A complete region query returns that region's
  stores; `South East` and `South West` also recognize the ledger's canonical
  `Southeast` and `Southwest` spellings.
- Search results show the full DMS region reference when it agrees with the
  effective region. The private Dealership panel also contains a read-only
  DMS ledger reference.
- Searching does not select or change the current deal. Explicit manager
  details and imported directory overrides retain precedence.
- Stores **202 Bohn Bros Toyota**, **209 Honda of Slidell** and **403 Dallas
  Dodge** remain identifiable by number/name with an unconfirmed region,
  because the supplied ledger leaves their DMS region empty.
- The raw STATE column is retained as neutral `ledgerCode` metadata. It mixes
  state abbreviations and internal codes and is not used as a tax jurisdiction.

## Verification

**147 targeted tests passed, 0 failed, 0 skipped**, covering the directory,
dealership workflow, actual native program composition, dealership branding,
product tax, main controller, customer window and manager tabs. The run used
the actual R5.10.9 native source and the original uploaded ledger. Directory
tests also preserve an independent normalized projection checksum so future
runs do not depend on the temporary upload.

Browser verification used the composed program with a synthetic deal at the
wide controller layout:

- Store 263 displays Rivertown Buick GMC and Southeast, with
  `Southeast (250, 260, 550) [C133248]` in the reference.
- Store 555 displays Honda of Bay County and North Atlantic.
- `C210651` returns 22 stores; `South East` returns 15 stores.
- Searching a different region preserves the selected store until a result
  is chosen.
- Store 202 remains region-unconfirmed and displays `Region not provided`.
- The controller, product rows, customer/vehicle fields, used-coverage controls
  and visible CPO shortcut remain present.

![Store lookup and updated region in the Manager](screenshots/R5.10.17-store-ledger.jpg)

The browser check was performed in the local composed preview. The production
page requires the user's existing sign-in; publication is verified through the
Sites deployment receipt.

## Scope

This release updates directory data, lookup references and release labels. The
protected native program is unchanged. Presentation, product defaults, warranty
behavior, tax-rule logic and existing controller features are preserved.

Refresh the Manager and confirm **R5.10.17** in the heading to load this build.
