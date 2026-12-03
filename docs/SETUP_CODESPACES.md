# Start VINORYX in GitHub Codespaces

Open a Codespace for `vinoryx/VINORYX` on the current `main` branch. In an existing Codespace, check the branch and preserve local edits before updating a clean `main` with `git pull --ff-only`. For a new local checkout, use `git clone https://github.com/vinoryx/VINORYX.git` and `cd VINORYX`.

From the GitHub repository root, verify the encrypted archive. Recovery requires Python 3, Git and GnuPG.

```sh
git status --short --branch
python3 scripts/restore_native.py --verify-archive
```

Use the private VINORYX Sites project's source credential at the hidden prompt in the following command. An owner with the offline recovery key can run `python3 scripts/restore_native.py --key-file /private/path/fixtures-recovery.key` instead. The current recovery guide explains both options. [Native recovery](SOURCE_RECOVERY_V49.md)

```sh
python3 scripts/restore_native.py --credential-stdin
. private_local/native-recovery/env.sh
git -C private_local/native-recovery/candidate rev-parse HEAD
```

The restore creates private checkouts named `v49`, `v150` and `candidate`, plus the exact standalone and Owner Manager HTML fixtures. Read the restored application's `AGENTS.md`, compare the target revision with the archive manifest and confirm the active Sites deployment before preparing a change. Keep work on a separate development branch and obtain owner approval before publishing. [Archive manifest](../recovery/native/manifest.json) · [Start here](../START_HERE.md)
