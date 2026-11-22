# Import into your current GitHub Codespace (NOT a new repository)

The owner screenshot shows `vinoryx/VINORYX` with a single initial README commit and an existing Codespace launching. Use the same existing Codespace after it connects.

**Download** `VINORYX_GitHub_Copilot_Pro_Ready_2026-11-22.zip` to your PC. In browser VS Code Codespace Explorer, upload the ZIP into the root of `VINORYX` (right-click Explorer, Upload, or drag-and-drop). **Do not upload the separate private recovery-source ZIP.**

Open VS Code terminal, then run (assuming the ZIP was uploaded into repo root):

```bash
cd "$(git rev-parse --show-toplevel)"
ls -la
# If you have already made changes, commit/stash them before switching branches.
git switch -c setup/copilot-pro-handoff
unzip -q VINORYX_GitHub_Copilot_Pro_Ready_2026-11-22.zip -d /tmp/vinoryx-handoff
cp -an /tmp/vinoryx-handoff/GITHUB_READY/. ./
python3 scripts/verify_import.py
# If previous same-named files existed, cp -an deliberately preserved them: inspect diffs and merge manually.
git status --short
# Add only the reviewed safe files, not the ZIP or private exports:
git add AGENTS.md .github .gitignore .gitattributes docs prompts scripts START_HERE.md BUNDLE_MANIFEST.json
git diff --cached --stat
python3 scripts/preflight.py --staged
# If preflight passes and the staged diff is expected:
git commit -m "chore: establish VINORYX Copilot Pro engineering workspace"
git push -u origin setup/copilot-pro-handoff
```

Open the proposed branch as a Pull Request against `main` in GitHub, review and merge only after verifying it contains docs/tools, not private exports. No production site deployment is part of this setup.

**If the ZIP was uploaded into a subfolder**, adjust path to it. If branch already exists, use `git switch setup/copilot-pro-handoff` instead of `git switch -c`. If the Codespace doesn't have unzip, Python's built-in zipfile can extract locally.

**Afterward**: Copilot Chat → paste `prompts/FIRST_MESSAGE_COPILOT_PRO.md`, or select a named custom agent from the chat's agent picker. Explicitly stop Codespace when done to save compute. Keep a Windows local clone and off-device backup.

Windows local path reported by prior Copilot:
`C:\\Users\\Christopher Craig\\Documents\\VINORYX`

Do not confuse the Windows folder with the `/workspaces/VINORYX` Codespace filesystem.
