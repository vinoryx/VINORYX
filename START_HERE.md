# VINORYX • GitHub Pro + Copilot Pro handoff

**22 November 2026 | Repository-ready instructions and tools, not the missing Site v49 application source.**

## Current observed state
- Owner's GitHub repository: `vinoryx/VINORYX`, private, `main`, one initial `README.md` commit (`f95a247` shown in owner screenshot). Do not replace that README or assume the history has been fetched.
- Owner showed GitHub Pro ($4/mo) and Copilot Pro ($10/mo) subscriptions, and $0 metered usage *at screenshot time*. Subscription prices exclude possible tax and additional usage.
- Browser VS Code was connecting to a GitHub Codespace. A Codespace is a remote VM, **not a permanent local copy**; commit/push work and keep an independent clone on the Windows PC.
- Your desired exact native application source: **ChatGPT Site v49**, recorded commit `0c60c24d0c31c2ddde57b4d601d0e02639496a2a` (recorded private candidate, not retrieved here). Shared Site v48 recorded commit `63a2dad884d00bd0ca07aea0c12a11f7211864e4`.
- An older `VINORYX_R5.10.30-rc.7_connected.zip` HTML export exists locally but it is **not** v49 and excludes two referenced JS dependencies. Do not call it the v49 source or put it on `main` as if it were authoritative.
- The preservation report identifies offline-verified local snapshots but no confirmed independent off-device backup and potential credential-like patterns in the older export.

## What is safe to upload now
Everything inside this `GITHUB_READY` directory is a documentation/scripts/configuration handoff with **no actual customer deals, employee directory, private export or credentials**. Start a separate branch and commit these files after `scripts/preflight.py --staged` passes. The parent ZIP and older HTML/ZIP are **not** part of the repository-ready content.

## First setup (Codespaces browser editor)
1. Let the existing Codespace finish connecting. Use the already-created Codespace, do not open another unnecessarily.
2. Upload the ZIP to the repository folder in VS Code Explorer. Open a terminal (View > Terminal). See `docs/SETUP_CODESPACES.md` for copy/paste commands.
3. Copy the contents of `GITHUB_READY` into the repository root **without overwriting a newer file**. Preserve the existing `README.md`, `main`, and Git history.
4. Run `python3 scripts/verify_import.py` and `python3 scripts/preflight.py --staged` after staging.
5. Create `setup/copilot-pro-handoff`, commit, push, open a PR, inspect, then merge. Do not deploy.
6. In Copilot Chat, use `prompts/FIRST_MESSAGE_COPILOT_PRO.md` as the first instruction. Project rules also load from `.github/copilot-instructions.md` and `AGENTS.md`.

## Next priority
**Recover the exact Site v49 source** using owner-authorized ChatGPT Site export/source access. Until it exists, do useful GitHub prep, tests, fixes independent of missing source, and clean architecture planning without pretending the source is present.

## Staying independent
A private GitHub repository keeps committed files, but does not back up a Codespace's uncommitted work, your ChatGPT Site's database, hosted services, or external secrets. On the Windows PC keep a cloned repository and independent off-device copies; see `docs/BACKUPS_AND_PORTABILITY.md`.
