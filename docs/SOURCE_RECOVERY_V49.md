# Restore the VINORYX application and its QA fixtures

The GitHub repository contains an encrypted snapshot under `recovery/native/`. It includes the native application's source, assets, lockfile, test suite, database migrations and Git objects for the archived commits. It also includes the exact Owner Manager and standalone HTML that the tests open. Saved deals, runtime credentials and production database contents belong to their existing storage systems.

| Material | Verified identity |
| --- | --- |
| V49 application | Git commit `0c60c24d0c31c2ddde57b4d601d0e02639496a2a`, tree `10083c89f627b9f4d5ea39d44361dd8109d56ad3` |
| V150 application | Git commit `c909efc221a6297e3aeb16fb9e1702eb84060a19`, tree `4d67cd432ef001a7f15dc11f81cc566bfd9d5d74` |
| V49 Owner Manager HTML | SHA-256 `0a8fbc333d20bb1aadb265c2c90ff3deadb5e844f1ddd0890e521719122254d6` |
| R5.10.9 standalone HTML | SHA-256 `dfba243e59ae16cc9a184757f5c54e5be96d18e732627365f1be30741d5c7704` |

The candidate SHA and the digest of each archive part are in the [manifest](../recovery/native/manifest.json). The source snapshot includes complete trees at the named revisions and stops its Git history at the archived baselines. Native Sites is the upstream source for later releases.

The manifest can carry an additional encrypted Git pack in `candidate_update`. Its `file` and `sha256` identify the ciphertext, and `base` identifies the original candidate in the multipart archive. Both restore modes use the same private passphrase for this pack. The restore command checks the base, imports the pack, verifies that the target descends from the base, and checks out `revisions.candidate`. Running `python3 scripts/restore_native.py --verify-archive` checks the encrypted files and their digests without a credential.

## Restore drill on December 3, 2026

Two fresh clones of GitHub main restored the same original files. One used the connected VINORYX Sites credential and one used the offline recovery key. Both verified the two HTML digests and the V49 and V150 Git revisions listed above. The recovered V49 source passed all 655 native tests. V150 passed all 1,054. Both runs used the original fixtures and recorded zero skips.

## Restore in Codex

Use the existing Sites project identified by `source.project_id` in the manifest. Request an ordinary Sites source credential for that project, leaving automatic publication off. Start the following command in the GitHub checkout. Pass the returned credential object to its hidden prompt or standard input. Keep it in memory. The restore script uses scoped Git authentication to read the recovery passphrase from the manifest's private Git commit.

```sh
python3 scripts/restore_native.py --credential-stdin
```

The script uses Git, GnuPG and Python 3. The result is under the ignored `private_local/native-recovery/` directory. The original Owner Manager file is `private_local/native-recovery/fixtures/VINORYX_V49_Owner_Manager.html`. The standalone file is `private_local/native-recovery/fixtures/VINORYX_R5.10.9_2026-11-18.html`. The `v49/`, `v150/` and `candidate/` folders under the same recovery directory are complete Git checkouts. Once restored, source `env.sh` in that directory before running the private application's native tests. Work on a separate branch or worktree when editing an archived revision.

## Review files in the restored draft

Open `candidate/docs/review/README.md` in the restored checkout for the draft review, the photo coverage ledger, the first-frame evidence and the Manager measurements. The owner preview launcher in that folder uses the restored application and a disposable local account. Its setup instructions are inside the ZIP.

## Offline recovery

An owner with an independent copy of the private recovery passphrase can restore from a GitHub clone without reaching Sites.

```sh
python3 scripts/restore_native.py --key-file /private/path/fixtures-recovery.key
```

The authorized private Git source also retains the two original HTML files on `qa/native-fixtures-v1` at commit `7304867e3bba01503e945aca2f3dbfb4e55a1038`. The frozen V49 HTML came from the Owner Preview repository at commit `f40514c2779148b31a2a310a3833ae496509b873`, under `runtime/private/controller.html`. The active Site and the GitHub web entry have separate deployment lifecycles.
