# CNERSH passwordless authentication cutover

## Non-negotiable behavior

- **Every existing email account uses a six-digit email OTP at sign-in**, regardless
  of whether its server-side role is `user`, `admin`, or `secretariat`.
- Google remains the only social provider and retains the CNERSH OTP gate.
- Sign-up is email-only and sends a verification link; it does not create a user
  until the link confirmation flow completes.
- Sign-in never creates accounts. Unknown and known addresses receive the same
  public response, body, status and comparable timing.
- Existing account IDs, roles, password hashes, OAuth identities, sessions and
  application data must be preserved unless a separate, explicit approval
  authorizes a specific cleanup. The new passwordless flow must not silently
  erase legacy hashes.
- CAPTCHA is adaptive, Terms use a new versioned policy, and domain policy is
  based on a production domain snapshot before allowlist enforcement.

## Current implementation status

This PR is a **foundation-only, draft**. It adds additive schema/migration
support for Terms acceptance, anonymous request idempotency and hashed
blocklist identifiers, plus aggregate-only inventory scripts. It does not
enable passwordless sign-in or change the live authentication routes yet.

This boundary is intentional. Better Auth's email OTP sign-in flow can remove
password credentials from accounts whose email was not previously verified.
That default conflicts with the explicit preserve-password decision. Do not
switch the plugin on until a tested compatibility layer has been designed for
those accounts and the whole flow is verified against the pinned package
versions. Do not set emailVerified to true just to bypass this behavior.

## Required pre-cutover inventory

Use a read-only database role or read replica. Run:

- `scripts/auth-domain-snapshot.sql`
- `scripts/auth-account-migration-snapshot.sql`

Share only aggregate output. Never send raw user email addresses, password
hashes, OAuth tokens, session tokens or database dumps.

## Production recovery / baseline

"Restart production from base" means redeploying a known Git baseline, not
resetting the production database. Do not run `prisma migrate reset`,
`prisma db push --force-reset`, `npm run db:reset`, or any command that
drops/recreates production tables. Take a verified database backup before
deploying any migration. The migration in this PR is additive and is not
required to restart the existing app.

## Local setup from a clean checkout

Use Node.js 22.22.2 or later (pin the same major/minor in local development
and CI), npm, PostgreSQL/Neon, and Redis.

```bash
git clone https://github.com/kenrique100/cnersh-webapp.git
cd cnersh-webapp
git checkout feat/passwordless-email-otp-cutover
npm ci
cp .env.example .env.local
```

Fill required values in `.env.local` using your secret manager. Never commit
secrets. At minimum the app needs the variables referenced by the repo,
including `DATABASE_URL`, `DIRECT_URL`, `REDIS_URL`,
`BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL`,
`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and the configured email
provider credentials. Check `.env.example` and deployment settings for the
full current list; do not copy production secrets into a local file.

For a new development database only:

```bash
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

For an existing production database after backup and reviewed migration:

```bash
npm ci
npm run db:generate
npm run db:migrate
npm run build
npm run start
```

Do not run the production commands until CI and staging checks pass. Vercel
normally runs the build/start lifecycle itself; do not manually run
`next start` on Vercel.

## Remaining implementation gates

1. Upgrade Better Auth and all release-coupled `@better-auth/*` packages
   together to a patched release, regenerate the lockfile with npm, and test
   every OAuth participant in one coordinated deployment.
2. Design a password-preserving OTP sign-in adapter for verified and
   unverified legacy accounts. No sign-in path may silently create a user.
3. Implement sign-up verification link that creates the account only after an
   explicit user click; GET/link preview must not consume the token.
4. Implement identical known/unknown response behavior, shared atomic limits,
   IP trust policy, idempotency, adaptive CAPTCHA, blocklists and webhook
   suppression.
5. Publish the approved new Terms text and version before recording consent.
6. Review production domain and identity snapshots; approve grandfathered
   domains before enforcing policy.
7. Complete tests: role-based OTP sign-in for all roles; unknown address;
   parallel code consumption; link GET vs POST confirmation; rate-limit races;
   password-hash preservation; Google linking/state/PKCE; CSRF/open redirects;
   email provider outage; cookie flags; migration and rollback.
8. Only after staging approval, enable behind a disabled-by-default feature
   flag and deploy all servers sharing Better Auth verification storage
   together.

## Safe commands

```bash
# inspect the diff and branch
git status
git diff master...HEAD
npm ci

# validate after the full runtime implementation is added
npx prisma validate
npm run db:generate
npx tsc --noEmit
npm run lint
npm test -- --runInBand
npm run build

# push your own continuation branch if needed
git push -u origin feat/passwordless-email-otp-cutover
```

No test or build result is claimed by this PR.
