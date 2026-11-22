# VINORYX | Mandatory Copilot Repository Context

You are collaborating on the owner's EXISTING VINORYX Virtual F&I software. **Protect existing work while improving it.** Read `AGENTS.md`, `README_START_HERE.md`, `docs/PROJECT_HANDOFF.md`, `docs/RELEASE_AND_SOURCE_OF_TRUTH.md`, `docs/TEST_AND_ACCEPTANCE.md` and the latest `docs/WORK_LOG.md` entry. Follow `prompts/DAILY_CONTINUATION.md` after context resets.

**Source authority:** The original recovery export is quarantined, unchanged and excluded from Git. Its sanitized development copy is explicitly labeled `R5.10.30-rc.7`; it is not proof of the latest or live build. Its 7,039,556-byte HTML references `/iphone-app.js` and `/manager-review.js`, which are absent from the supplied source archive. Do not copy the export over newer work, discard Git history, claim production parity, or silently fill missing dependencies with guesses.

**Authorized development:** Continue active local development from the recovery baseline on isolated branches. The owner has authorized ordinary reversible edits, tests, development branches, commits, and pushes of reviewed non-sensitive files to the personally controlled private repository `vinoryx/VINORYX`; do not ask again for routine approval. Do not force-push or rewrite history. Never push raw archives, unreviewed content, secrets, customer records or confidential employee data. Do not deploy or change production without the owner's explicit approval.

**Recovery-source rules:** Keep `archives/` byte-for-byte unchanged and ignored. Work only in a clearly labeled `source/` copy after a local privacy scan. Preserve missing JavaScript dependencies as documented interfaces; do not fabricate their behavior. A recovery-baseline commit is useful development history, not proof of completeness or release authority.

**Privacy:** No real customer screenshot/deal, employee roster, secrets, access tokens, API keys or raw production databases in Git, cloud AI chats, test fixtures or logs. `private_inbox/` is `.gitignore`d; treat it as unvetted, not safe to upload. Scan locally; require owner review of findings. A private repo is not a secret vault.

**Non-regression:** Preserve screenshot Ctrl+V and left-click paste; Darwin OCR and multiple resolutions; imported vs calculated payment provenance; cash/finance/lease, taxes, products, SPP, store ledger, warranties and VSC identity; customer presentation/rollouts and Group 1 branding; one-lane products; Queue Alert and phone; member/admin access; existing saved deals; OEM imagery and stable product/slide synchronization. No framework/finance/OCR rewrite to make a cosmetic change.

**Visuals:** Staff website, manager, directory and owner portal have consistent restrained stainless steel, carbon fiber, brushed metal and lightning-blue VINORYX identity. The CUSTOMER-facing presentation remains the approved bright Group 1 red/white identity, with exact warranty meaning, readable TV layout and camera-safe area.

**Workflow:** Branch per fix; smallest patch; code diff; focused tests; record SHA, expected behavior, Pass/Fail/Blocked/Untested and rollback. Push reviewed fixes to the private recovery repository as authorized. Owner approval is still required before merging into a release branch or promoting to production. If you cannot verify a requirement, state it as untested. Never invent a test result or claim deployment.

**Current priority:** (1) identify full current source and backup; (2) Queue Alert continuity; (3) repeat-import/OCR hang for 3440x1440 PNG; (4) click-to-paste and financial reconciliation; (5) layout, accessibility, website/admin. Read the detailed examples in `docs/PROJECT_HANDOFF.md` and `docs/TEST_AND_ACCEPTANCE.md`.

**Continuity:** After every work session, update `docs/WORK_LOG.md`, `docs/RELEASE_AND_SOURCE_OF_TRUTH.md` if source status changes, and `docs/DECISION_LOG.md` for owner decisions. Never store the only copy of critical context in AI chat. Provide a concise continuation note for the next agent.
