# Historical R5.10.30-rc.7 offline preview

This preview serves the owner's actual recovered HTML, not native Site v49. The
server verifies its recorded SHA-256, binds to `127.0.0.1:4173`, and serves
only `/`, `/app`, and the optional `/concept`. For the historical HTML, it
changes the remote base URL in memory and adds guards for external links and
windows. A restrictive
Content-Security-Policy blocks network connections and forms. The original
file is never edited. These safeguards are not a security certification; use
fictional data, avoid external links and never use this preview for real deals.

Run the VS Code task **VINORYX historical offline preview**, or run
`node scripts/recovery-preview.cjs`. In Codespaces, forward port 4173 **private**
and open its private forwarded `/app` address. Stop the task when finished.
The preview may disappear when the Codespace stops. Local browser storage in
this preview is not a backup.

The HTML ZIP does not contain `/iphone-app.js`, `/manager-review.js`,
`/iphone-app.css`, `/manifest.webmanifest`, or `/icons/vinoryx-180.png`.
It also does not contain the referenced `/ocr/tesseract-5.1.1/` runtime.
Authentication, server APIs, external resources and integrations are unavailable
in offline mode. Do not infer the behavior of the complete application.

The optional `/concept` route serves the owner's supplied
`VINORYX_OWNER_CONCEPT_PREVIEW.html` from the ignored private recovery
directory, only if its SHA-256 matches the supplied review kit. It is a
standalone **design concept, not the application or v49**, and its controls use
fictional demonstrations. If the private file is absent the route returns 404;
a checksum mismatch returns an error. It uses the same network-blocking policy.

## Reproducible checks

- `node --test tests/recovery-preview.browser.cjs` runs browser checks against
  the already running preview. It requires Node.js, Playwright and its Chromium
  browser, installed separately from the source repository. Use a fresh browser
  context and fictional data only; the test blocks non-local browser requests.
- The test covers Manager and Queue control rendering, screenshot import
  control presence, package selection, manual payment and tax entry,
  presentation launch and customer-name synchronization. It also checks
  synthetic Queue capture through compact/acknowledge/restore, and verifies a
  missing OCR engine produces an error without changing two fictional fields.
  It does **not** prove OCR accuracy, product mapping, tax/SPP calculations,
  physical capture, phone alerts, or signing.
- The saved-customer recall expectation is marked TODO because the historical
  preview showed the edited name after recall despite recording the original
  fictional name in local storage. Investigate save/recall semantics and the
  missing backend before interpreting this as a production defect.
- `python3 -m unittest discover -s tests -v` checks the existing offline Python
  tools; `python3 scripts/check_recovered_syntax.py <html>` parses inline
  JavaScript without executing it.

The owner-downloadable backup is local to this Codespace under
`.vinoryx-private-recovery/VINORYX-private-recovery-backup-20261122.zip`.
Download it through the private VS Code Explorer and keep it in a protected,
independent location; the ZIP is not encrypted. Never commit or publish it.
