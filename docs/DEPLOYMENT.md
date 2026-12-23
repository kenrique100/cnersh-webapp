# Deployment Runbook

## Required platform configuration

- Node.js 22.22.2 or newer
- PostgreSQL with pooled `DATABASE_URL` and migration-safe `DIRECT_URL`
- Shared Redis through `REDIS_URL`
- Better Auth base URL, secret, trusted origins, and Google OAuth credentials
- UploadThing v7 `UPLOADTHING_TOKEN` (JWT-style token beginning with `eyJ`)
- Resend credentials and sender identity
- Sentry project configuration
- A strong `CRON_SECRET`

Use `.env.example` as the canonical variable list.

### Build time versus run time

`next build` runs with `NODE_ENV=production` and imports every route while collecting page data, but it serves no requests. The build therefore needs only `DATABASE_URL` (for `prisma generate`) and the Sentry upload settings; the UploadThing client is created on first use and the Redis guard is skipped during the build phase, so a missing `UPLOADTHING_TOKEN` or `REDIS_URL` no longer fails the build.

At run time the following are checked when `src/lib/auth.ts` is first imported, which happens on every page that reads the session, including the home page. If any is missing the whole site answers 500, not just sign-in:

- `BETTER_AUTH_SECRET`
- `BETTER_AUTH_URL`
- `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`

`REDIS_URL` is required at run time for every route that imports the rate limiter, cache, or idempotency store, and `UPLOADTHING_TOKEN` for the first upload or deletion.

On Vercel, tick each variable for both Production and Preview, and trigger a new deployment after saving: variables are read at build time, so an existing deployment does not pick them up. The 500 page Next renders in this state is prerendered at build time and cannot carry the per-request CSP nonce, so the browser console also shows nonce violations. Those are a symptom of the 500; fix the variable and they disappear. The runtime log for the failing request names the missing variable directly.

## Release flow

```mermaid
flowchart LR
    PR[Pull request] --> CI[Tests, lint, type check, audit]
    CI --> Backup[Database backup]
    Backup --> Preflight[Duplicate-session preflight]
    Preflight --> Migrate[Prisma migrate deploy]
    Migrate --> Build[Next.js production build]
    Build --> Deploy[Deploy application]
    Deploy --> Smoke[Security and workflow smoke tests]
    Smoke --> Monitor[Monitor logs and Sentry]
```

## Pre-deployment checks

```bash
npm ci
npx prisma validate
npx tsc --noEmit
npm test -- --runInBand
npm run lint
npm audit
npm run build
```

Before migration `20260909223000_unique_committee_session_schedule`, resolve duplicate committee sessions sharing a `sessionType` and `sessionDate`; the unique index cannot be created while duplicates exist.

```bash
npm run db:dedupe:sessions          # read-only report and plan
npm run db:dedupe:sessions:apply    # merge non-conflicting duplicate groups
```

Because `CommitteeSession` has no dependent relations, collapsing a group cannot orphan records. The script merges agenda entries as a union, carries over any field present on only one row, backs up deleted rows to `backups/`, and leaves groups with conflicting committee data untouched for manual resolution. Exit code `2` means duplicates still need a human decision. See `DEPLOYMENT.md` for the full procedure.

## Migration and deployment

```bash
npm run db:migrate
npm run build
npm run start
```

Do not use `prisma db push --accept-data-loss` against production.

## Security smoke tests

- Anonymous file read, file view, and file deletion return an authentication error.
- A signed-in user cannot access another user’s file.
- Protected file responses contain `Cache-Control: private, no-store`.
- An administrator cannot grant administrator or secretariatistrator roles.
- A regular user cannot invoke community server actions.
- Link preview rejects localhost, private networks, metadata addresses, and rebinding attempts.
- Authentication and upload limits fail closed if Redis is unavailable.
- Cron requests without the correct bearer secret are rejected.
- Health endpoints do not expose raw infrastructure errors.

## Workflow smoke tests

- A draft protocol can restore, autosave, pass completeness checks, and submit once.
- A reviewer with a conflict is excluded and loses protocol access.
- An active reviewer can save and submit one assignment-scoped evaluation.
- Protocol transitions outside the legal state matrix are rejected.
- Review completion requires the configured number of submitted evaluations.
- Committee session creation is safe under retry.
- Appeals enforce eligibility and time windows.
- SAE dates cannot be in the future.

## Custom domain

After adding the domain in the hosting provider and configuring DNS:

1. Use the canonical public hostname consistently in Vercel Production environment variables:
   - `BETTER_AUTH_URL=https://www.cameroon-national-ethics-com.net`
   - `NEXT_PUBLIC_APP_URL=https://www.cameroon-national-ethics-com.net`
   - `BETTER_AUTH_TRUSTED_ORIGINS=https://www.cameroon-national-ethics-com.net,https://cameroon-national-ethics-com.net`
2. Keep the apex domain redirected to the canonical `www` hostname. Both owned HTTPS origins are explicitly trusted by Better Auth; do not trust arbitrary Vercel preview hostnames.
3. In Google Cloud Console, add this exact authorized redirect URI:
   `https://www.cameroon-national-ethics-com.net/api/auth/callback/google`
   The URI must match the deployed `BETTER_AUTH_URL` exactly.
4. Redeploy Production after changing environment variables. Then test Google sign-in from the canonical `www` URL in a private browser window.
5. Confirm HSTS, CSP, cookies, redirects, email links, uploads, and Sentry on the final domain.

### CSP unsafe-eval reports

Production intentionally omits the `unsafe-eval` source. Do not add it to silence a browser warning: doing so weakens protection against script injection. Server-side calls such as Redis client's `eval()` do not execute in the browser and are not the cause of a browser CSP violation. If a production browser still reports blocked evaluation, identify the offending client bundle or third-party script using its source map and browser initiator stack, then remove or replace that code path. Browser extensions can also generate CSP console messages; reproduce in a clean profile before attributing the violation to the site.

## Rollback

1. Stop new writes if data integrity is at risk.
2. Roll back the application to the previous known-good release.
3. Prefer a forward database migration over destructive down migrations.
4. Restore from backup only when forward repair is unsafe.
5. Preserve logs and audit records for incident review.
