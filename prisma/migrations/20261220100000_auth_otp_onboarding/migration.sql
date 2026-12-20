ALTER TABLE "user"
  ADD COLUMN "twoFactorEnabled" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "onboardingCompleted" BOOLEAN NOT NULL DEFAULT false;

-- A verified Google identity already proves control of the email address.
UPDATE "user" AS u
SET "cnershVerified" = true
WHERE u."emailVerified" = true
  AND EXISTS (
    SELECT 1 FROM "account" AS a
    WHERE a."userId" = u."id" AND a."providerId" = 'google'
  );

-- Do not prompt existing Google users who already have both profile fields.
UPDATE "user"
SET "onboardingCompleted" = true
WHERE "profession" IS NOT NULL AND "profession" <> ''
  AND "image" IS NOT NULL AND "image" <> ''
  AND EXISTS (
    SELECT 1 FROM "account" AS a
    WHERE a."userId" = "user"."id" AND a."providerId" = 'google'
  );

CREATE TABLE "twoFactor" (
  "id" TEXT NOT NULL,
  "secret" TEXT NOT NULL,
  "backupCodes" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "verified" BOOLEAN NOT NULL DEFAULT false,
  "failedVerificationCount" INTEGER NOT NULL DEFAULT 0,
  "lockedUntil" TIMESTAMP(3),
  CONSTRAINT "twoFactor_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "twoFactor_userId_key" ON "twoFactor"("userId");
ALTER TABLE "twoFactor" ADD CONSTRAINT "twoFactor_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
