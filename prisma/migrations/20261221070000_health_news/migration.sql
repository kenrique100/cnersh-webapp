CREATE TYPE "health_news_status" AS ENUM ('ACTIVE', 'ARCHIVED', 'DELETED');
CREATE TABLE "health_news" (
"id" TEXT NOT NULL, "title" VARCHAR(200) NOT NULL, "url" TEXT NOT NULL, "category" VARCHAR(80) NOT NULL DEFAULT 'Health',
"status" "health_news_status" NOT NULL DEFAULT 'ACTIVE', "archivedAt" TIMESTAMP(3),
"createdById" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
CONSTRAINT "health_news_pkey" PRIMARY KEY ("id"),
CONSTRAINT "health_news_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE);
CREATE TABLE "health_news_view" (
"id" TEXT NOT NULL, "newsId" TEXT NOT NULL, "viewerKey" TEXT NOT NULL, "viewedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
CONSTRAINT "health_news_view_pkey" PRIMARY KEY ("id"),
CONSTRAINT "health_news_view_newsId_fkey" FOREIGN KEY ("newsId") REFERENCES "health_news"("id") ON DELETE CASCADE ON UPDATE CASCADE);
CREATE UNIQUE INDEX "health_news_view_newsId_viewerKey_key" ON "health_news_view"("newsId", "viewerKey");
CREATE INDEX "health_news_view_newsId_viewedAt_idx" ON "health_news_view"("newsId", "viewedAt");
CREATE TABLE "health_news_click" (
"id" TEXT NOT NULL, "newsId" TEXT NOT NULL, "viewerKey" TEXT NOT NULL, "clickedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
CONSTRAINT "health_news_click_pkey" PRIMARY KEY ("id"),
CONSTRAINT "health_news_click_newsId_fkey" FOREIGN KEY ("newsId") REFERENCES "health_news"("id") ON DELETE CASCADE ON UPDATE CASCADE);
CREATE UNIQUE INDEX "health_news_click_newsId_viewerKey_key" ON "health_news_click"("newsId", "viewerKey");
CREATE INDEX "health_news_click_newsId_clickedAt_idx" ON "health_news_click"("newsId", "clickedAt");
CREATE TABLE "health_news_audit_log" (
"id" TEXT NOT NULL, "newsId" TEXT, "actorId" TEXT, "action" VARCHAR(32) NOT NULL, "details" JSONB,
"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
CONSTRAINT "health_news_audit_log_pkey" PRIMARY KEY ("id"),
CONSTRAINT "health_news_audit_log_newsId_fkey" FOREIGN KEY ("newsId") REFERENCES "health_news"("id") ON DELETE SET NULL ON UPDATE CASCADE,
CONSTRAINT "health_news_audit_log_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE);
CREATE INDEX "health_news_status_createdAt_idx" ON "health_news"("status", "createdAt");
CREATE INDEX "health_news_createdById_createdAt_idx" ON "health_news"("createdById", "createdAt");
CREATE INDEX "health_news_audit_log_newsId_createdAt_idx" ON "health_news_audit_log"("newsId", "createdAt");
CREATE INDEX "health_news_audit_log_actorId_createdAt_idx" ON "health_news_audit_log"("actorId", "createdAt");
