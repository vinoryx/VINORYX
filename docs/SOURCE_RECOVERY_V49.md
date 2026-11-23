# Exact Site v49 recovery target

## Confirmed from saved owner-development handoff, NOT a verified extracted source tree
| Item | Recorded identifier | Proof limitation |
|---|---|---|
| Requested private candidate | **ChatGPT Site v49** | Source commit only recorded, not fetched |
| Candidate commit | `0c60c24d0c31c2ddde57b4d601d0e02639496a2a` | Unverified against Git object database |
| Shared Site v48 | `63a2dad884d00bd0ca07aea0c12a11f7211864e4` | Historical handoff record |
| v49 test suite | 655 passed, 0 failed, 0 skipped (reported) | Must reproduce on recovered exact build |
| v49 known unresolved issue | 14,866,915-byte 3440x1440 PNG 10th sequential import stalled | Must reproduce |
| R5.10.30-rc.7 | Older/different HTML export, 7,039,556 bytes, preserved locally in ignored recovery directory | **Not verified as v49 source**; references `/iphone-app.js`, `/manager-review.js` not in ZIP |
| Site v42 | Historical review/export artifact | Not v49 |

## Recovery procedure
1. In the existing owner's ChatGPT Work → Sites project, select the **existing VINORYX Site**. Use the supported Site editor/source history or authorized export with owner session. Do **not** try to bypass a 401 or computer-use restriction.
2. Locate version **49** and exact commit `0c60c24d0c31c2ddde57b4d601d0e02639496a2a`. Export the complete project (not just HTML) and build/dependency information to the Windows local workspace. If Site source export is usage-blocked, preserve this request for owner/support; do not guess or replace it.
3. Preserve the downloaded archive intact in **local private quarantine**, outside Git. Generate SHA-256 and content inventory. Check for real secrets/PII locally with `scripts/preflight.py --path /path/to/private-source` (do not paste findings values into chat).
4. Reconcile tree, package/dependencies, generated vs source files, missing `/iphone-app.js` and `/manager-review.js`, server/backend handlers, database schema, authentication/hosting dependencies and assets. A source ZIP alone does not automatically contain production data.
5. Import only reviewed source into an `import/site-v49-verified` branch. Keep exact-original archive outside Git; add a clean initial source checkpoint after checks. Do not change production.
6. If export cannot be completed, mark **SOURCE NOT RECOVERED**. Work independently on safe tools/docs; avoid claiming v49 was reconstructed from old copies.

Private-path preflight scans configured credential patterns in text files up to
64 MiB. Files over 6 MiB remain flagged for manual review even if scanned;
larger files and archives are not scanned by this check. It is not a PII or
security audit, and archive members require separate review.

## Links from the owner's historical development handoff (may require sign-in)
- Existing site: `https://vinoryx.super-ibex-0147.chatgpt.site/app`
- Owner preview: `https://vinoryx-owner-preview.super-ibex-0147.chatgpt.site/app`
- v49 OCR evidence: `https://vinoryx-owner-preview.super-ibex-0147.chatgpt.site/ocr-proof.html`
- ChatGPT Space Current Build: `https://chatgpt.com/space/page_d3984beeb44081919a30c963c7fd115b`

401 for unauthenticated requests is an access restriction, not evidence the source was deleted or that another hosting service contains it.
