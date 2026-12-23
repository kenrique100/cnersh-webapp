-- Read-only account inventory for passwordless rollout planning.
-- Aggregate-only output: no email addresses, names, user IDs, account IDs,
-- password hashes, access tokens, refresh tokens, or session tokens are shown.
-- Run against a read replica or a read-only PostgreSQL connection.

-- Existing user population by role and verification state.
SELECT
  COALESCE(NULLIF(lower(btrim("role")), ''), 'user') AS role,
  "emailVerified" AS email_verified,
  COUNT(*)::bigint AS account_count
FROM "user"
GROUP BY COALESCE(NULLIF(lower(btrim("role")), ''), 'user'), "emailVerified"
ORDER BY role, email_verified DESC;

-- Linked identity providers by user role.
SELECT
  COALESCE(NULLIF(lower(btrim(u."role")), ''), 'user') AS role,
  a."providerId" AS provider,
  COUNT(*)::bigint AS linked_account_count
FROM "account" a
JOIN "user" u ON u."id" = a."userId"
GROUP BY COALESCE(NULLIF(lower(btrim(u."role")), ''), 'user'), a."providerId"
ORDER BY role, provider;

-- Count password hashes that will be preserved during the initial rollout.
-- The hashes themselves are never selected or exported.
SELECT
  COUNT(*) FILTER (WHERE a."password" IS NOT NULL)::bigint AS accounts_with_password_hash,
  COUNT(DISTINCT a."userId") FILTER (WHERE a."password" IS NOT NULL)::bigint AS users_with_password_hash
FROM "account" a;

-- Provider identity collisions that must be reviewed before adding a unique
-- (providerId, accountId) constraint. Only aggregate counts are returned.
SELECT COUNT(*)::bigint AS duplicate_provider_identity_groups
FROM (
  SELECT a."providerId", a."accountId"
  FROM "account" a
  GROUP BY a."providerId", a."accountId"
  HAVING COUNT(*) > 1
) duplicates;

-- Case/whitespace-normalized email collisions. The current exact email
-- unique constraint does not by itself rule out all normalized collisions.
SELECT COUNT(*)::bigint AS normalized_email_collision_groups
FROM (
  SELECT lower(btrim("email"))
  FROM "user"
  WHERE "email" IS NOT NULL
  GROUP BY lower(btrim("email"))
  HAVING COUNT(*) > 1
) duplicates;
