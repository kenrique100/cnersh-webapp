# Passwordless authentication migration: domain inventory

This branch begins the passwordless authentication migration with a read-only
production-domain inventory. It is intentionally a separate preparation step:
the application must not enforce a new domain allowlist until existing
institutional domains have been reviewed.

## Run

1. Use a read-only PostgreSQL connection or a read replica.
2. Run `scripts/auth-domain-snapshot.sql`.
3. Share the aggregate result with the migration reviewer.
4. Do not export the underlying `user` table or paste raw email addresses.

The query reports counts by normalized email domain, account role, and email
verification status. It does not return user IDs, email addresses, names,
password hashes, sessions, or other direct identifiers.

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
