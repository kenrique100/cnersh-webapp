-- READ-ONLY. Run against a read replica or a read-only PostgreSQL role.
-- Aggregate counts only: no addresses, names, IDs, credentials or tokens.
SELECT
  lower(split_part(btrim("email"), '@', 2)) AS domain,
  COALESCE(NULLIF(lower(btrim("role")), ''), 'user') AS role,
  "emailVerified" AS email_verified,
  COUNT(*)::bigint AS account_count
FROM "user"
WHERE "email" IS NOT NULL
  AND position('@' IN btrim("email")) > 1
  AND split_part(btrim("email"), '@', 2) <> ''
  AND length(btrim("email")) - length(replace(btrim("email"), '@', '')) = 1
GROUP BY 1, 2, 3
ORDER BY 1, 2, 3 DESC;

SELECT COUNT(*)::bigint AS malformed_or_blank_email_count
FROM "user"
WHERE "email" IS NULL OR length(btrim("email")) = 0
   OR position('@' IN btrim("email")) <= 1
   OR split_part(btrim("email"), '@', 2) = ''
   OR length(btrim("email")) - length(replace(btrim("email"), '@', '')) <> 1;
