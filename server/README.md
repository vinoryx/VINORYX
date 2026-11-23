# VINORYX API foundation (development only)

This Node 22 / Vercel catch-all API is an isolated development foundation. It
does not add an app UI, provider sign-in flow, owner Admin screen, production
database, or complete VINORYX application. The historical R5.10.30-rc.7
frontend remains unreviewed and must not be deployed as a substitute.

## Routes

- `GET /api/session`: returns the current enrolled user's `owner` or `member`
  role.
- `GET /api/deals?limit=50&offset=0`: lists only the signed-in member's deals.
- `POST /api/deals`: saves one JSON object. The raw JSON is stored as PostgreSQL
  `jsonb`; the response carries a version ETag.
- `GET /api/deals/:uuid`: returns only the caller's deal.
- `PUT /api/deals/:uuid`: requires the current `If-Match` ETag. Competing writes
  return `412` instead of silently overwriting one another.
- `GET /api/admin/members`: owner-only identity-subject directory.
- `POST /api/admin/members`: owner-only enrollment by the exact OIDC subject;
  new enrollment is inactive.
- `PUT /api/admin/members/:uuid`: owner-only activation or revocation. No
  endpoint grants owner role or repository access.

All API routes require a verified RS256 bearer token. Issuer and audience are
configured server-side; keys are fetched only from the configured HTTPS JWKS
URL. Membership is looked up on every request. Database row-level security is
forced on member and deal tables, and each request's queries run in a
transaction with identity context. Use an application database role with
`NOBYPASSRLS`, no table ownership, and only the grants required by the API.

## Configuration and owner bootstrap

The Vercel Node function requires these server-side environment variables:

- `VINORYX_DATABASE_URL`: PostgreSQL connection URL with exactly one
  `sslmode=verify-full` parameter and a trusted TLS certificate.
- `VINORYX_OIDC_ISSUER`: exact HTTPS issuer expected in signed access tokens.
- `VINORYX_OIDC_AUDIENCE`: API audience expected in signed access tokens.
- `VINORYX_OIDC_JWKS_URL`: HTTPS endpoint for the issuer's signing keys.

No values, database credentials, tokens, or real user identities belong in Git.
There is no owner account seeded by this code: provision the existing owner
subject once through an independently authenticated database-administration
channel, after selecting and verifying the identity provider. The API itself
cannot create or promote an owner. There is no password login, OAuth callback,
cookie/session flow, invitation email, billing, or organization membership UI.
Do not enroll colleagues until the provider, owner subject, secure deployment
configuration, and staging protections are independently verified.

Apply `migrations/001_deal_storage.sql` with the trusted database owner, then
grant the API role `USAGE` on the schema and `SELECT` on `vinoryx_members`,
`INSERT`/`UPDATE` on `vinoryx_members`, and `SELECT`/`INSERT`/`UPDATE` on
`vinoryx_deals`. Grant only what is required; run the API as a separate role
that neither owns these tables nor bypasses row security. The migrations do
not configure managed backups, point-in-time recovery, retention, or restore.

## Local fictional-data verification

`npm run test:deal-api` checks signed-token validation and fail-closed runtime
configuration. The full database integration test is opt-in and accepts only
a local Unix socket or localhost database named `vinoryx_test`:

```sh
VINORYX_TEST_PG_SOCKET=/absolute/path/to/socket npm run test:deal-api
```

The integration test creates a temporary schema and least-privilege role,
exercises owner/member access, private save/recall, activation/revocation,
RLS, concurrent updates, and malformed/oversized requests, then removes only
its own schema and role. It uses fictional identities and values. It does not
test a real OIDC provider, hosted database, Vercel project, browser login UI,
or production backup.
