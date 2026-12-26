-- Additive authentication migration foundation. Existing user/account/session/
-- verification rows and password hashes are not updated or deleted.

CREATE TABLE "terms_acceptance" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "policyVersion" TEXT NOT NULL,
  "acceptedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "source" TEXT NOT NULL DEFAULT 'email-signup',
  CONSTRAINT "terms_acceptance_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "terms_acceptance_userId_policyVersion_key"
  ON "terms_acceptance"("userId", "policyVersion");
CREATE INDEX "terms_acceptance_acceptedAt_idx"
  ON "terms_acceptance"("acceptedAt");
ALTER TABLE "terms_acceptance" ADD CONSTRAINT "terms_acceptance_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "auth_request_idempotency" (
  "id" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "requestHash" TEXT NOT NULL,
  "state" TEXT NOT NULL DEFAULT 'PENDING',
  "response" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "auth_request_idempotency_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "auth_request_idempotency_key_key" ON "auth_request_idempotency"("key");
CREATE INDEX "auth_request_idempotency_action_expiresAt_idx" ON "auth_request_idempotency"("action", "expiresAt");
CREATE INDEX "auth_request_idempotency_expiresAt_idx" ON "auth_request_idempotency"("expiresAt");

CREATE TABLE "auth_blocklist_entry" (
  "id" TEXT NOT NULL,
  "blockType" TEXT NOT NULL,
  "identifierHash" TEXT NOT NULL,
  "reason" TEXT NOT NULL,
  "createdById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expiresAt" TIMESTAMP(3),
  CONSTRAINT "auth_blocklist_entry_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "auth_blocklist_entry_blockType_identifierHash_key" ON "auth_blocklist_entry"("blockType", "identifierHash");
CREATE INDEX "auth_blocklist_entry_expiresAt_idx" ON "auth_blocklist_entry"("expiresAt");
CREATE INDEX "auth_blocklist_entry_blockType_idx" ON "auth_blocklist_entry"("blockType");
ALTER TABLE "auth_blocklist_entry" ADD CONSTRAINT "auth_blocklist_entry_createdById_fkey"
  FOREIGN KEY ("createdById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
