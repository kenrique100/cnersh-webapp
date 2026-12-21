-- Preserve existing privileged accounts while changing the application role name.
UPDATE "user"
SET "role" = 'secretariat'
WHERE LOWER("role") = 'superadmin';
