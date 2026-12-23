-- Read-only production domain inventory for the passwordless-auth rollout.
-- Run against a read replica or a read-only database connection.
-- This query intentionally returns aggregate counts only; it never exports
-- user email addresses, names, IDs, or other direct identifiers.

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
GROUP BY
  lower(split_part(btrim("email"), '@', 2)),
  COALESCE(NULLIF(lower(btrim("role")), ''), 'user'),
  "emailVerified"
ORDER BY domain, role, email_verified DESC;

-- Separate aggregate for malformed or blank stored addresses.
SELECT COUNT(*)::bigint AS malformed_or_blank_email_count
FROM "user"
WHERE "email" IS NULL
   OR position('@' IN btrim("email")) <= 1
   OR split_part(btrim("email"), '@', 2) = ''
   OR length(btrim("email")) - length(replace(btrim("email"), '@', '')) <> 1
   OR length(btrim("email")) = 0;
