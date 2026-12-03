# Owner evidence: historical offline candidate

> This November handoff records the source and checks available at the time. Restore the verified V49 and V150 applications and both native QA fixtures using the [current recovery guide](SOURCE_RECOVERY_V49.md).

Evidence recorded 2026-11-22. **This is not a v49 release or a production
candidate.** The branch generates a private modified historical variant in
memory; the original export remains unchanged. Check its commit with `git log -1`.

| Item | Evidence / status |
|---|---|
| Native v49 | BLOCKED: recorded `0c60c24d0c31c2ddde57b4d601d0e02639496a2a` is not in this Git repository's available objects. Obtain the complete owner-authorized export and verify it. |
| Native v48 | BLOCKED: recorded `63a2dad884d00bd0ca07aea0c12a11f7211864e4` is not available locally. v47/v48/v49 changes cannot be reconciled without source. |
| Live build | UNVERIFIED: no authenticated production inspection or deployment in this work. |
| Historical source | PASS: original R5.10.30-rc.7 HTML SHA-256 `9a2a09c1abb844476f2673585ece8480fa5b54d943b323948c580fcd6d0f83db`; ZIP `2f3d845a722f2efafb1272fed9c53fb1ef6de261eebc58864318a71aa169607a`. Not identified as v49. |
| Historical preview | PASS: localhost, private Codespaces port, restrictive network policy and fictional data. `/app` is the isolated baseline; `/candidate` adds the historical Queue retry and Manager styling; `/concept` is the owner review concept. None is production. |
| Browser checks | PASS: 13 candidate tests, plus 2 recall checks on the baseline. The previous recall TODO was an incorrect assumption about active-deal autosave. Synthetic frame-read retry fails on the baseline and passes on the candidate. These are isolated headless Chromium checks, not complete acceptance. |
| Queue/OCR | See `QUEUE_OCR_REGRESSION.md`: opt-in local OCR and synthetic tests pass; real Darwin and device notification acceptance remain blocked or untested. |
| Phase 9 quote review | PASS: Manager-only candidate note shows the fictional one-cent mismatch without altering the capture. Incomplete or conflicting evidence is withheld. Not a complete finance, tax or SPP certification. |
| Mountain and warranty | BLOCKED: exact mountain asset missing; its development URL returns a descriptive 404. Ram defaults remain potentially inaccurate for individual vehicles; do not treat them as verified warranty coverage. |
| Owner Admin | BLOCKED: native backend, identity and membership database not recovered; no operational member or billing controls were implemented. |
| Preview incident | Port 4173 is private now. The server has no request access log; startup logs did not establish access or timing. Historical HTML includes a staff identifier; an adversary could have accessed the source while the port was public. Limited local pattern checks found no configured credential-like matches, not a comprehensive audit. Actual access and duration remain unknown. |
| Sensitive data | Original exports and concept stay in ignored private local storage. Browser tests use fictional data. Automated scans are heuristic and cannot certify privacy. The local backup is unencrypted and must be downloaded and protected independently. |

Production, actual customer data and owner-approved presentation content were
not changed. External application dependencies and backend remain unavailable.
