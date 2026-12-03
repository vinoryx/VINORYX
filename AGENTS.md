# VINORYX | Shared engineering instructions (Copilot, Codex, other agents)

VINORYX is the owner's existing Virtual F&I platform. **Continue it, do not recreate it.** The project owner wants active progress with small, recoverable improvements, not repetitive read-only audits or an approval stop before ordinary edits.

## Source of truth

Start from the checked-in encrypted native archive and read `docs/SOURCE_RECOVERY_V49.md`. Use the connected VINORYX Sites credential with `scripts/restore_native.py` to recover the application and both fixtures into a private checkout. The manifest identifies V150, the recovered V49 source, the candidate and both fixture digests. Confirm the current deployment in Sites before choosing a later baseline. Use the restored application's engineering and release instructions.

The downloadable R5.10.9 HTML and the V49 Owner Manager export are different native QA inputs. Keep decrypted source, fixture HTML, the recovery passphrase, runtime credentials and deal data out of this public repository. Use the original private Sites Git repository for active application changes. Keep production promotion subject to the owner's explicit approval.

## Allowed autonomy
- Without repeated permission: create branches, implement bounded changes on available source, add tests, organize docs, run locally, inspect Git diffs, commit and push to a private **development branch**, and prepare PRs.
- Do not deploy/merge to a shared production site, rewrite financial formulas, alter live data/accounts, make services public, disable access controls, spend money, or rotate live credentials without explicit owner approval.
- If a 401 or built-in Computer Use restriction blocks the native ChatGPT Site, record it once; **do not bypass it**. Continue safe independent tasks and report the exact missing authorization or export.

## Do not regress
- Darwin OCR and clipboard click/Ctrl+V/upload, multi-capture merging, manual edits, undo, duplicate/session guards, verified value provenance.
- Finance/cash/lease, taxes, SPP, quoted vs estimated amounts, product identities, $0 vs missing, warranty/VSC/CPO/AS-IS, store ledger, save/recall.
- The approved Group 1 bright customer deck, coverage timelines, paired reveal arrows, menu comparisons and bottom-right camera-safe area.
- One product lane in Manager; one lane in each of Premium/Preferred/Value; Light/Dark Manager switch; independent customer presentation.
- Continuous Queue Alert with minimize/restore and independent PC/phone outputs.
- Existing invites/users, private directory, admin ownership, OEM photo overrides; no removed features unless current owner requirements explicitly retire them.
- Staff theme: stainless/satin metal, subtle carbon fiber, graphite and lightning blue; customer theme remains Group 1 white/red.

## Quality
- Establish a checkpoint, edit the smallest relevant scope, validate expected behavior, provide actual before/after data or label untested, and update `docs/WORK_LOG.md`.
- Use fictional data. Never put real customers, employee contacts, bank/tax data, screenshots, API keys, credentials, or production databases in repository/AI context.
- Stop when a candidate is unsafe to commit; don't silently expose it. Work around missing secrets with templates/stubs that clearly say they are not functional.
- Keep production unchanged until separately authorized. Code rollback and live customer-data rollback are different operations.
