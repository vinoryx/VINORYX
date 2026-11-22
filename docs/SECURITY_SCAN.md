# Local-only preservation scan — 2026-11-22

The scan examined 43 local text/document files and the handoff archive's private-inbox text entries. It printed counts only; matched values were not displayed or reviewed.

| Artifact | Potential match category | Count |
|---|---|---:|
| R5.10.30-rc.7 HTML | Google API-key-shaped strings | 2 |
| R5.10.30-rc.7 HTML | AWS access-key-shaped strings | 3 |
| R5.10.30-rc.7 HTML | US phone-number-shaped strings | 28 |
| V59.8 HTML | US phone-number-shaped strings | 12 |
| V59.7 backup HTML | US phone-number-shaped strings | 11 |
| `VINORYX.md` handoff note | US phone-number-shaped strings | 2 |

No configured PEM, GitHub-token, OpenAI-key, Stripe-key, or email pattern matched in the scanned files. These are heuristic matches only: they may be code/test false positives, but were not manually verified. Treat the affected exports as sensitive and **do not upload them** until the owner reviews them locally. No application files were uploaded to GitHub.

## Follow-up review of the R5 recovery baseline — 2026-11-22

A fresh local scan of the preserved R5 standalone HTML and the sole HTML entry in its original ZIP found **0** Google-key-shaped, AWS-key-shaped, GitHub-token, email, or PEM-private-key matches. The prior report of 2 Google-key-shaped and 3 AWS-key-shaped matches could not be reproduced against the preserved HTML or the text files currently under `archives/`; treat that earlier result as unresolved, not as evidence that credentials are present or absent.

The R5 HTML has 28 phone-shaped heuristic matches. Each context was reviewed with the matched digits masked. They are code/UI false positives (CSS stacking values, encoded/checksum constants, warranty URLs and IDs, OCR character whitelists, geometric coordinates, and SVG path data); no personal phone number was identified. The decoded embedded Queue Alert HTML has one additional phone-shaped match in a checksum initialization, also a code false positive. No matched values were displayed.

V59.8 and V59.7 also contain phone-shaped matches; those contexts were not reviewed and those snapshots remain quarantined. This review does not prove that customer/employee information, other secret formats, licensed assets, or sensitive content are absent. ZIP entries outside the verified R5 HTML and unrecognized formats still require separate review. The original owner brief remains in the quarantined handoff archive and is not included in the development copy.

Before every push, run `scripts/Scan-Private-Source.ps1` against the intended development files and review all new findings locally. A private repository is not a secret vault.

The final staged-file scan covered 39 candidate files. It found only 28 code/coordinate/URL false positives in each of the R5 development HTML and its generated Queue Alert build, plus one checksum false positive in `queue-alert.html`; the generated build's 28 matches are unchanged baseline content. No key, token, email, or credential-pattern matches were found. No matched values were printed.
