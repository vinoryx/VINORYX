# VINORYX | Shared engineering instructions (Copilot, Codex, other agents)

VINORYX is the owner's existing Virtual F&I platform. **Continue it, do not recreate it.** The project owner wants active progress with small, recoverable improvements, not repetitive read-only audits or an approval stop before ordinary edits.

## Source of truth
- The target for exact recovery is **ChatGPT Site v49**, source commit recorded as `0c60c24d0c31c2ddde57b4d601d0e02639496a2a`. The tracked main branch holds **handoff scaffolding only** until the exact v49 source is imported and verified; an older reference export may exist locally in the ignored recovery directory.
- Site v48 is the previously recorded shared build, commit `63a2dad884d00bd0ca07aea0c12a11f7211864e4`.
- `R5.10.30-rc.7` is an older/different supplied export, *not* evidence that it is the native v49 source. Never overwrite later code with that export.
- Consult `docs/SOURCE_RECOVERY_V49.md`, `docs/WORK_LOG.md`, and the current release ledger before changes. Document uncertainty; do not invent files, commits, test results, or URLs.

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
