-- Additive username field for profile onboarding.
-- Existing accounts remain valid with a NULL username until they choose one.
ALTER TABLE "user" ADD COLUMN "username" TEXT;
CREATE UNIQUE INDEX "user_username_key" ON "user" ("username");
