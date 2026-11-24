# Group 1 store ledger reference

## Canonical source

VINORYX's store directory is reconciled against the
[Group 1 ledger supplied by Christopher Craig](https://chatgpt.com/library?file_id=libfile_e462de53312481918f98eaab5de608c4&account_id=personal),
received November 19, 2026. The attachment is named `Pasted markdown(3).md`.
The received date does not assert the source's original publication or effective
date. Future changes should cite a newer explicit ledger or a confirmed manual
correction.

Original attachment SHA-256:
`4a67e16011ee23d426aafebc9d35e91ff52c2a91f14f2e42a4ec85270a304743`.

The source has two parallel store lists in different sort orders. Both contain
the same **145 unique store IDs**, with identical names and source codes and no
duplicates. Join the lists by store ID. The DMS REGION column belongs to the
left-hand store on that row; it must not be applied to the unrelated right-hand
store. The employee and VFI manager columns are not imported into the directory,
and the complete attachment is not checked into the application repository.

## Reconciliation in R5.10.17

All 145 existing store IDs and names already matched the supplied ledger. This
update resolves **16 previously unresolved regions**, retains **3 genuinely
missing regions**, and records the full DMS region metadata supplied for the
remaining **142 stores**. No region conflicts appear within this supplied file.

| Newly resolved store | Dealership | Region |
| --- | --- | --- |
| 233 | Pat Peck Honda | Southeast |
| 251 | World Toyota | Southeast |
| 253 | Jim Tidwell Ford | Southeast |
| 258 | Mercedes-Benz of Augusta | Southeast |
| 259 | Rivertown Ford | Southeast |
| 261 | Rivertown Toyota | Southeast |
| 263 | Rivertown Buick GMC | Southeast |
| 264 | Rivertown Subaru of Columbus | Southeast |
| 266 | Mercedes-Benz of Buckhead | Southeast |
| 555 | Honda of Bay County | North Atlantic |
| 556 | VW of Panama City | North Atlantic |
| 558 | Audi North Miami | North Atlantic |
| 559 | Estero Bay Chevrolet | North Atlantic |
| 560 | Lexus of Fort Myers | North Atlantic |
| 561 | Acura of Fort Myers | North Atlantic |
| 582 | BMW of Mobile | North Atlantic |

The ledger's canonical spellings are **Southeast** and **Southwest**. Six existing
`South East` labels and 26 existing `South West` labels are normalized accordingly.
Store **607 Messer Hyundai** remains **North Texas**; this source provides an
explicit assignment rather than a conflict.

## DMS region reference

| Region | DMS tenant/group codes | DMS account | Stores |
| --- | --- | --- | ---: |
| Howard | OK25, KS50 | C133043 | 14 |
| McCall | TX500 | C143091 | 23 |
| Southeast | 250, 260, 550 | C133248 | 15 |
| North Atlantic | NJ780 | C210651 | 22 |
| North East | MA300 | C134341 | 21 |
| South Central | TX400 | C211092 | 9 |
| Southwest | TX525 | C135277 | 26 |
| North Texas | TX600 | C210551 | 7 |
| West | CA700 | C137585 | 5 |
| Missing in supplied ledger | — | — | 3 |

### Missing regions

| Store | Dealership | Source code | DMS region |
| --- | --- | --- | --- |
| 202 | Bohn Bros Toyota | BN | Not supplied |
| 209 | Honda of Slidell | LA | Not supplied |
| 403 | Dallas Dodge | KZ | Not supplied |

These entries have `regionStatus: "missing"`, a blank region and empty DMS
metadata. They are missing rather than contradictory, so `regionConflict` is
false. Do not supply a region from neighboring rows, another store, geographic
location, brand or source code. An explicit confirmed correction can fill them.

## Field meanings and boundaries

| Field | Meaning |
| --- | --- |
| `id` | Exact store number from the ledger. |
| `name` | Exact supplied dealership name, with surrounding whitespace removed. |
| `region` | Short DMS region name, or blank when not supplied. |
| `regionStatus` | `confirmed` for an explicit source assignment; otherwise `missing`. |
| `regionConflict` | Whether the source contains competing region assignments; false for this ledger. |
| `ledgerCode` | Raw value from the source column labeled STATE. |
| `dmsRegion` | Full source region string, including tenant codes and C number. |
| `dmsCodes` | Each code inside the region's parentheses, preserved as text. |
| `dmsAccount` | Source C number, without brackets. |

The source's STATE column mixes US state abbreviations with codes such as **BH,
SM, BN, IR, KZ and MX**. `ledgerCode` deliberately preserves that neutral meaning.
Neither it nor the DMS group/account supplies a sales-tax state, tax rate or
customer tax jurisdiction. For example, the ledger assigns several Florida
stores and BMW of Mobile in Alabama to **North Atlantic**.

Supplied name spellings such as `Geneis of SW Houston`, `Honda Ownings Mills` and
`RoundTreee Ford` are retained. Recognition aliases can improve matching without
silently renaming the canonical ledger values. Explicit current-deal manual
edits remain separate from this directory source.

## Verification

`tests/store-directory.test.mjs` verifies the complete staff-free ledger
projection against an independently recorded checksum; the tests do not require
the temporary upload to remain available. It also checks all 16 resolved entries,
the nine region-group counts and exact DMS codes, the three blanks, neutral
source-code handling, provenance, immutability and repeated loading.

For a direct comparison against the original attachment, set
`VINORYX_STORE_LEDGER_SOURCE` to its local path when running the same tests. This
additionally checks the original attachment hash, both independent store lists,
and their complete ID/name/source-code agreement.

Staff-free ledger projection SHA-256:
`12ea442afffd8e5618dc66af018a7f7161964f70e80bf0a8bc9f7886c58f5e7b`.

## Verified business names added in R5.10.18

The ledger can retain an older dealership name while Darwin uses a current
business name. Both names must resolve to the same store number. A verified
display name changes the default visible dealership name while preserving the
ledger's original `name` and its unchanged projection checksum.

| Store | Original ledger name | Verified current name | Region / DMS |
| --- | --- | --- | --- |
| 125 | Sterling McCall Chevrolet | Group 1 Chevrolet Spring | McCall / TX500 / C143091 |

The dealership's [official rebrand notice](https://www.group1chevroletspring.com/about-us/group-1-rebrand/)
explicitly confirms this name change, effective September 2025. Verified
November 19, 2026. The same current name appears in the user's Darwin screenshot.

`displayName`, the immutable `aliases` list, `aliasSource` and `aliasVerifiedAt`
record this evidence separately from the supplied ledger. Screenshot matching
and controller search index the current, original and verified alternate names.
Matching stays unique by store number; competing identities remain unresolved.
Native identity resolution uses the verified display name by default, while
explicit manager and imported-directory overrides retain precedence. The old
ledger name remains visible in the private DMS reference.

The original R5.10.17 checks covered ledger identities and region assignments
but missed rebranded Darwin headers. R5.10.18 adds the exact Spring name,
legacy saved-deal recovery, ambiguity and current-name display regressions,
and verifies the actual user screenshot through the browser import workflow.
