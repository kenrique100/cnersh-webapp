-- READ-ONLY aggregate account migration inventory. Never export raw tables.
SELECT COALESCE(NULLIF(lower(btrim("role")), ''), 'user') AS role,
       "emailVerified" AS email_verified, COUNT(*)::bigint AS account_count
FROM "user"
GROUP BY 1, 2 ORDER BY 1, 2 DESC;

SELECT COALESCE(NULLIF(lower(btrim(u."role")), ''), 'user') AS role,
       a."providerId" AS provider, COUNT(*)::bigint AS linked_account_count
FROM "account" a JOIN "user" u ON u."id" = a."userId"
GROUP BY 1, 2 ORDER BY 1, 2;

SELECT COUNT(*) FILTER (WHERE a."password" IS NOT NULL)::bigint AS accounts_with_password_hash,
       COUNT(DISTINCT a."userId") FILTER (WHERE a."password" IS NOT NULL)::bigint AS users_with_password_hash
FROM "account" a;

SELECT COUNT(*)::bigint AS duplicate_provider_identity_groups
FROM (SELECT "providerId", "accountId" FROM "account"
      GROUP BY "providerId", "accountId" HAVING COUNT(*) > 1) d;

SELECT COUNT(*)::bigint AS normalized_email_collision_groups
FROM (SELECT lower(btrim("email")) FROM "user" WHERE "email" IS NOT NULL
      GROUP BY lower(btrim("email")) HAVING COUNT(*) > 1) d;
