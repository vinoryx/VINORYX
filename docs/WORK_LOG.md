# VINORYX work log

## 2026-11-23 | Native v50 private baseline

- Branch `recovery/native-site-v50`, tested code commit `39c93a2dc7dffa250d8b9c9c2be5d41e43a22dab`, draft PR #19. The branch was fast-forwarded to `a3639e9f9b5189f8af1914c893476ab8c339355f`, which changes only the handoff documentation. The earlier checkout and its staged and unstaged work were preserved.
- `npm run install:ci` and `npm run build` passed in the separate worktree. A private Codespaces preview runs on port 4174. An isolated local D1 database was initialized with the existing migrations and the documented loopback mock identity; no production data or accounts were changed.
- The original mountain WebP returned HTTP 200 and decoded in Chromium at 1672 by 941 pixels. Rendering in the actual customer window is **blocked**, not verified.
- The native Manager program is encrypted in `protected/program-r5109.sealed` and requires the owner-managed `PROGRAM_R5109_KEY`. The key is not configured in this Codespace. After supported local mock sign-in, `/app` returns HTTP 503, "Program temporarily unavailable". The supplied mock authentication only accepts loopback hosts; the forwarded Codespaces URL also needs an approved private authentication path. No access control was bypassed.
- Focused native tests: 67 passed, 2 skipped; full native Node suite: 583 passed, 80 skipped, 0 failed; standalone Queue Alert suite: 96 passed, 8 skipped, 0 failed. These are unit/integration results, not the requested full-browser Cash or mountain checks. The skipped native-source-dependent cases require the authorized Manager fixture.
- **Not completed:** actual customer-window scenery, Paste/Choose file against the same fictional zero-total Cash screenshot, selected-versus-offered behavior, and end-to-end stall/retry. No Cash or OCR fix has been claimed or pushed.
- Next: provide the existing native program key through the owner's secure runtime configuration, not chat or Git, and establish an authorized private preview identity path. Then run the requested fictional browser checks against the native source before changing or releasing it.
