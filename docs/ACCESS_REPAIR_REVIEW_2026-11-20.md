# VINORYX access repair — approved release

Status: Christopher approved reviewed Site version 37 with "APPROVE"; production deployment succeeded.

- Live website: [VINORYX](https://vinoryx.super-ibex-0147.chatgpt.site)
- Approved and deployed source: `93259af823aa031604baad73e185c9c36ad9257a`
- Successful deployment: `appgdep_6b00fb5407108191b24720a2b63b4892`
- Release: Site version 37, including the inherited version 36 vehicle-photo background and dealership-name fixes.

## Problem confirmed

The existing private website accepts the two previously approved external viewer emails, but application membership still requires a separate one-use activation link. Production inspection found outstanding invitations and no activated memberships. One observed activation POST was rejected with HTTP 403 because the browser sent `Origin: null`, even though its browser-controlled `Sec-Fetch-Site` value was `same-origin`.

The existing `BETA_TESTERS` setting also fixes the list at exactly two people. The owner cannot add, edit, or replace a person through the application.

## Reviewed behavior

- People already approved in the application directory use the ordinary `/app` link and sign in with their listed ChatGPT email. A first verified visit binds their Site-scoped account ID, without a second activation link.
- The owner can add a person, edit name and organization, correct a sign-in email, replace a person, pause/resume access, and remove/restore a directory record.
- The directory is durable and initializes from the existing approved configuration once. Removed people do not reappear when the server restarts.
- Replacing a joined person stops the old membership and creates an unbound replacement record. The new person does not inherit the prior person's user ID or deal storage namespace.
- An existing denied/revoked membership stays blocked until the owner explicitly restores it.
- The owner remains the only administrator. Mutations verify that role on the server, require POST and same-origin evidence, and reject stale revisions.
- Null/missing Origin is accepted only when browser-controlled Fetch Metadata proves `same-origin`; foreign origins, cross-site requests and unproven null origins remain rejected.
- Copy program link and Copy login instructions only write to the clipboard. No invitations or messages are sent automatically.

## Hosting access remains separate

The website retains its existing custom/private viewer policy: Christopher is the sole owner/administrator, the approved external viewers are `jdenver@group1auto.com` and `mkusez@group1auto.com`, and there are no editors or groups. Application code does not pretend that saving a directory row changes the platform's Viewer list. A newly added or changed email also needs Viewer access in the website's Sharing settings. The same ChatGPT email must be used in both places. Existing approved viewers already meet this requirement.

## Scope

The changes are confined to owner/member access, its database tables, relevant tests and preview documentation. The approved Manager Controls, customer presentation, Group 1 branding, vehicle imagery, calculations, deal storage and Queue behavior are preserved.

## Review and publication

The owner reviewed the concrete preview and explicitly approved Site version 37 with "APPROVE". Deployment of that exact reviewed source succeeded as recorded above. The release includes the appended schema migration and reviewed access code while retaining the existing database and Viewer policy. The standing instruction in `AGENTS.md` still requires a concrete preview and explicit approval before future updates; this approval does not authorize additional runtime changes.

## Verification completed

All focused checks passed on the reviewed source:

| Suite | Passing checks |
| --- | ---: |
| Durable access directory and SQLite transactions | 24 |
| Existing authorization, invitations and protected routes | 44 |
| Owner directory backend | 9 |
| Existing admin UI | 15 |
| Hosted program composition and account storage | 18 |
| Legacy invitation browser-script behavior | 11 |
| Initial beta configuration parser | 9 |
| New people routes and real activation failure regression | 10 |
| New people UI and clipboard behavior | 8 |
| **Total** | **148** |

The production Worker build completed successfully. The browser preview used only an in-memory test database and synthetic identities. Actual browser interactions verified add, edit, replace, pause, resume and copy instructions. A listed sample account opened the app directly without a secret invitation and then appeared Active in the owner directory.

No real friend login was performed during review; its synthetic checks did not change production membership or hosting policy. After explicit approval, the native Sites deployment reported success for Site version 37 and returned the live URL recorded above. That verifies publication; it does not establish that either friend has completed a real login.

Preview: `docs/screenshots/VINORYX_People_Access_Preview.jpg` (sample accounts).
