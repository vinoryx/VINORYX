# VINORYX iPhone app review

## Release state

The photo and access update is live as Site version 38 at
https://vinoryx.super-ibex-0147.chatgpt.site/app. Its source is
`145e96665745bb4d81659f53b1c4098decff2178`, deployed as
`appgdep_6b010399f414819189c9306429377a8f` after Christopher said
"Now release updates".

The subsequent iPhone work described here is a prepared, separately saved update.
It has not been published under the standing preview-and-approval rule. The
self-contained `preview/VINORYX_iPhone_Install_Preview.html` is an actual rendering
document for the new setup page, with its icon embedded. It is not a screenshot
or an on-device test of the Manager.

## What the iPhone update adds

- A VINORYX Home Screen web app with the existing V icon, standalone display and
  a stable `/app` launch URL. The manifest scope covers the existing member,
  owner and installation pages.
- An **Install on iPhone** link and `/install` guide. It uses the same approved
  ChatGPT account as the hosted program. Owner and member authorization remains
  enforced, including paused accounts and conflicting account identities.
- Larger Manager touch controls, 16px editable fields, safe-area padding and
  vertical scrolling on phone layouts. Desktop layout and calculations remain
  on their existing path.
- A customer presentation inside the phone app with **Back to Manager**,
  **Previous**, **Menu / slides** and **Next**. Rotating a phone retains this
  view. On phones, menu packages stack vertically with payments below their
  protection details.
- The phone presentation uses the original deal engine and the existing
  sanitized customer projection. It does not copy the deal into another app or
  use a second calculation engine.
- Screenshot imports reserve their presentation quietly while Manager remains
  available for review. The presentation becomes visible after the current
  projection is ready.
- The older standalone desktop HTML download is hidden on narrow phone portal
  screens. It remains available on desktop.

## How installation works after release

1. Open the live VINORYX website in Safari on the iPhone.
2. Open **Share** and choose **Add to Home Screen**. Depending on the Safari
   layout, Share is inside the page menu.
3. Keep **Open as Web App** enabled if it is shown, then choose **Add**.
4. Open the VINORYX icon and sign in with the approved ChatGPT email if prompted.

This is a Home Screen web app, not an App Store submission or signed native
binary. A connection is required. No offline cache of authenticated program
pages, customer data, or APIs was introduced.

## Data and notification limits

The existing per-account browser storage is preserved. Photos, drafts and
follow-ups on a desktop computer do not automatically appear in iPhone Safari
or the installed Home Screen app. Safari and a Home Screen app can have
separate saved data. Supported photo formats remain PNG, JPEG and WebP.

The ChatGPT daily planner remains separate. Installing VINORYX does not enable
ChatGPT push permissions, subscribe the website to Web Push, or prove that a
phone received a notification. Desktop screen capture and Zoom monitoring also
remain subject to the actual browser/device capabilities.

The version 38 photo catalog still has 42 exact model/year entries. The optional
licensed global image provider is not configured; this release does not claim
automatic OEM photos for every worldwide vehicle or VIN paint verification.

## Validation

- Production build completed successfully.
- Nine new manifest, metadata and installation-access tests passed.
- Seventy-six affected phone/controller/customer-projection tests passed; one
  pre-existing test requiring the optional native source fixture was skipped.
- Twelve existing Manager-layout tests passed.
- Eighteen hosted-program composition tests passed.
- Forty-four legacy access checks passed after retaining support for simple
  showcase fragments, along with the people-directory and owner-console checks.
- JavaScript syntax checks, CSS parsing and whitespace validation passed.

The focused tests use synthetic accounts, real local SQLite and DOM/viewport
fixtures. A source review found no extra storage or background network path.
They do not establish behavior on a physical iPhone.

The existing browser URL-policy block prevented visual browser verification and
end-to-end Safari installation, sign-in, keyboard handling and photo-picker
checks. No alternate browser or access workaround was used. The earlier final
photo-toolbar/upload verification gap from version 38 also remains recorded.

## Primary references

- Apple iPhone guide:
  https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/27/ios/27
- WebKit Home Screen behavior:
  https://webkit.org/blog/17333/webkit-features-in-safari-26-0/
- WebKit browser/app storage behavior:
  https://webkit.org/blog/14787/webkit-features-in-safari-17-2/
- ChatGPT task notification controls:
  https://help.openai.com/en/articles/10291617-scheduled-tasks-in-chatgpt
