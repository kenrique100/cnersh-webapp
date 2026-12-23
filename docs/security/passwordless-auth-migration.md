# Passwordless authentication migration: domain inventory

This branch begins the passwordless authentication migration with a read-only
production-domain inventory. It is intentionally a separate preparation step:
the application must not enforce a new domain allowlist until existing
institutional domains have been reviewed.

## Run

1. Use a read-only PostgreSQL connection or a read replica.
2. Run `scripts/auth-domain-snapshot.sql`.
3. Run `scripts/auth-account-migration-snapshot.sql`.
4. Share only the aggregate results with the migration reviewer.
5. Do not export the underlying `user` or `account` tables or paste raw email addresses.

The domain query reports counts by normalized email domain, account role, and
email verification status. The account inventory query reports counts by role,
verification state, linked provider, password-hash presence, and duplicate
identity groups. Neither query returns user IDs, email addresses, names,
password hashes, OAuth tokens, sessions, or other direct identifiers.

## Decisions already approved

- CAPTCHA: adaptive; no normal-flow challenge.
- Terms: a new, versioned policy. The actual policy text/version must be
  approved before it is presented to users or accepted server-side.
- Domain policy: inspect existing domains first; propose a grandfathered
  allowlist from the aggregate snapshot.
- Existing passwords and accounts: preserve all data during rollout. Do not
  delete password hashes or existing account records without separate approval.

## Operational limitation

The GitHub integration does not provide access to the production database or
deployment secrets. The domain inventory therefore must be run by an authorized
operator with read-only database access. No production data has been accessed
or changed by this migration branch.

## Implementation gates before enabling passwordless authentication

- Upgrade Better Auth and its release-coupled packages to a patched release
  before enabling Magic Link alongside Google OAuth. The current lockfile
  resolves Better Auth 1.7.6; the 1.7.7 release fixes a critical OAuth-state /
  Magic Link token confusion issue. All deployments sharing verification
  storage must be upgraded in one coordinated cutover.
- Do not enable a new Magic Link flow while the deployed package remains
  vulnerable.
- The new Terms policy needs actual approved text, a stable version identifier,
  and a published URL before sign-up can record acceptance. A database record
  alone is not evidence that a user saw the correct policy.
- Confirm the existing Redis configuration supports atomic counters and
  atomic one-time verification consumption across all deployed instances.
- Keep Google account linking disabled unless the identity is verified and
  the provider's email authority meets the approved linking rule.
- No feature flag may default to enabled until migration tests, browser tests,
  email delivery tests, and production domain review have passed.
