# Vercel staging readiness

## Current result

**A functional application preview is blocked.**
The tracked repository is development handoff tooling and browser tests, not a
deployable VINORYX frontend. There is no tracked application entry point,
production build command, Vercel project configuration, authentication service,
or server API. `package.json` describes historical-preview test tooling only.
On 2026-11-23 the owner reported that the existing `vinoryx` Vercel project
was connected to the private repository and its first deployment was READY.
That deployment's URL, contents, and protection have not been independently
verified here; READY alone does not establish application functionality.
GitHub's deployments API returned no records, but the current main commit's
Vercel status was successful and linked to a Vercel deployment details page.
This workspace has no linked Vercel project or CLI.

The local R5.10.30-rc.7 export is an incomplete historical reference, not Site
v49. It is held outside Git and its offline preview is assembled in memory by
`scripts/recovery-preview.cjs`. The export references missing application
assets and backend integrations. The offline preview intentionally blocks
external connections and forms; deploying it would not create a working,
secure staging application. No placeholder authentication, API, or storage
should be added to make a deployment appear functional.

## Dependency and capability inventory

| Area | Present evidence | Hosting status |
|---|---|---|
| Frontend and Manager | Historical HTML is outside the tracked source tree; no tracked app entry point or build script | Blocked until complete application source is imported and verified |
| OCR | Pinned Tesseract.js and generic English data support local synthetic tests; the specialized `vin-fast-v1` data and complete production OCR asset set are absent | Not production-ready; worker paths and assets need an app build and hosted-browser verification |
| Authentication, owner/admin, membership | No tracked identity provider integration, server authorization, membership API, or database | Blocked; do not simulate login or grant testers GitHub access |
| Saved deals and recall | Historical browser tests exercise local `localStorage`; no server persistence or cross-device restore exists in the tracked project | Browser-local only; not durable, shared, or a production backup |
| Queue Alert | Historical UI and synthetic browser capture tests exist | Browser simulation only; physical screen capture, Windows notifications, audio, phone delivery, and background continuity are not established |
| Customer presentation | Historical HTML contains presentation behavior, but the original mountain image and other referenced application assets are absent | Full Group 1 imagery, logos, coverage animations, and native parity are unverified |
| Financial and product behavior | Synthetic OCR tests cover selected quotes and Sell Price-versus-Daily safeguards | Not a complete finance/tax/SPP/product certification and not a production acceptance run |
| Vercel/GitHub deployment | Owner reports the existing `vinoryx` project is connected and a first deployment is READY; GitHub reports a successful Vercel status on main | Application URL, contents, and protection unverified; no functional preview claimed |

Evidence and recovery limits are also recorded in
[`HISTORICAL_PREVIEW.md`](./HISTORICAL_PREVIEW.md),
[`RECOVERY_SOURCE_MANIFEST.md`](./RECOVERY_SOURCE_MANIFEST.md), and
[`SOURCE_RECOVERY_V49.md`](./SOURCE_RECOVERY_V49.md).

## Staging architecture after source recovery

1. Import the complete, owner-authorized source and dependencies on an isolated
   development branch. Preserve the historical export as reference only.
2. Verify a reproducible build and local acceptance before deploying through
   the existing `vinoryx` Vercel project. Keep the existing ChatGPT-hosted
   application and its data untouched.
3. Use a dedicated `staging` branch/environment and a separate staging domain.
   Protect preview deployments with Vercel Authentication for authorized
   Vercel team members. Do not give application testers GitHub repository
   access. If external testers cannot use Vercel Authentication, the owner must
   choose an access method and confirm any plan cost before enabling it.
4. Keep production promotion separate from ordinary merges. Use a
   GitHub-protected production environment with explicit owner approval and
   promote the already-tested deployment/commit only. Disable or configure
   Vercel's default Git production deployment behavior so a routine merge
   cannot publish automatically.
5. Keep application secrets in the hosting provider's environment settings,
   never in Git. Use separate staging credentials and a synthetic-data store.
   Confirm server-side authorization, backups, restore, retention, and audit
   behavior before any real user or deal data is considered.
6. Exercise a code rollback against a previous immutable deployment and test
   data restore separately. A deployment rollback does not roll back database
   mutations.

Vercel documentation to use when the owner connects the project:

- [Git deployments](https://vercel.com/docs/git)
- [Vercel for GitHub](https://vercel.com/docs/git/vercel-for-github)
- [Deployment Protection](https://vercel.com/docs/deployment-protection)

Vercel Authentication protects deployments for authorized Vercel users; it
does not create VINORYX application accounts or replace application-level
authorization. Password protection has plan and per-project cost constraints;
do not enable paid features without the owner's explicit selection.

## Work-computer access block

The owner reported FortiSASE blocking the branch preview URL:

`https://vinoryx-git-feature-historical-presentation-review-vinoryx.vercel.app`

The screenshot shows the URL through a local URL filter as blocked. This is
work-network policy, not evidence that GitHub or Vercel rejected the
deployment. Do not use DNS, proxy, certificate, browser or VPN workarounds.
The authorized network administrator must add the exact preview hostname as
an allowed/exempt URL in FortiSASE for the owner's work identity. Allow both:

- `vinoryx-git-feature-historical-presentation-review-vinoryx.vercel.app`
- `vercel.com/sso-api/*` if Vercel Authentication SSO is enabled

The administrator should verify the resolved rule by name and test it from
the owner's actual work computer. The exact preview is branch-specific and
will change when the branch, deployment, or team project changes. It is not a
permanent VINORYX customer URL. A stable staging hostname should be used
after DNS, TLS and the VINORYX application entrypoint are established.

This URL is protected by Vercel deployment authentication and is not VINORYX
owner/member authentication. It must not be used as an application account
screen or as evidence that real deals are securely stored. The owner also must
authorize and configure VINORYX server-side owner login, member login and
private deal access before colleague use.

## Owner actions required

- Recover and authorize the complete source/dependency export for the intended
  historical staging candidate or native Site v49. Include referenced UI
  modules, OCR runtime/model, presentation assets, backend/API handlers, and
  the authentication and persistence contracts. Do not rename an old export
  to v49.
- Provide authorized access to the existing `vinoryx` Vercel project and its
  preview settings, select build settings after source recovery, and verify
  deployment protection. Do not create a second project. This workspace has
  no Vercel CLI or local project link.
- Decide which non-repository pilot testers are authorized and which Vercel
  protection method they can use. This must not grant them GitHub repository
  access.
- Approve any later production environment/release policy separately. No
  production switch, migration of accounts/deals, billing, or paid hosting
  option is authorized by this readiness check.

## Release verification gates

- [ ] Exact source provenance and required files reviewed; no historical
  candidate mislabeled as v49.
- [ ] Build and tests pass from a clean GitHub runner, not only in Codespaces.
- [ ] Staging deployment is access-restricted and uses fictional data.
- [ ] OCR layouts, multi-screenshot deal isolation, quoted payments, Sell Price,
  product selection, Manager correction, and save/recall pass on staging.
- [ ] Group 1 assets, coverage arrows, menu behavior, and customer launch are
  verified against the approved source.
- [ ] Queue Alert passes independently; physical Windows/phone behavior is
  tested on devices and not inferred from browser simulation.
- [ ] Server-side owner/member authorization, persistent storage, backup, and
  restore are validated.
- [ ] Production promotion requires explicit owner approval and rollback is
  rehearsed without altering live data.

Current local OCR and offline Manager/Presentation/Queue passes are useful
historical-candidate evidence only. They are not a hosted build, staging
verification, native v49 parity result, or production-readiness claim.
