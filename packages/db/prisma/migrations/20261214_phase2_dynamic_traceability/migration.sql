-- Migration Phase 2 : Traçabilité (source), Statut de traduction, Révisions de pages, Traductions UI & Activation
CREATE TYPE "TranslationStatus" AS ENUM ('OFFICIAL', 'TO_VALIDATE', 'PLACEHOLDER');

ALTER TABLE "SiteSetting" ADD COLUMN IF NOT EXISTS "source" TEXT;

CREATE TABLE IF NOT EXISTS "UiTranslation" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "key" TEXT NOT NULL UNIQUE,
  "group" TEXT NOT NULL DEFAULT 'common',
  "valueJson" JSONB NOT NULL,
  "source" TEXT,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "UiTranslation_group_idx" ON "UiTranslation"("group");

ALTER TABLE "Page"
  ADD COLUMN IF NOT EXISTS "translationStatus" "TranslationStatus" NOT NULL DEFAULT 'OFFICIAL',
  ADD COLUMN IF NOT EXISTS "source" TEXT,
  ADD COLUMN IF NOT EXISTS "previewToken" TEXT;

CREATE TABLE IF NOT EXISTS "PageRevision" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "pageId" TEXT NOT NULL REFERENCES "Page"("id") ON DELETE CASCADE,
  "version" INTEGER NOT NULL,
  "titleJson" JSONB NOT NULL,
  "blocksJson" JSONB NOT NULL,
  "note" TEXT,
  "authorId" TEXT REFERENCES "User"("id"),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "PageRevision_pageId_version_idx" ON "PageRevision"("pageId", "version");

ALTER TABLE "NewsArticle"
  ADD COLUMN IF NOT EXISTS "isActive" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "sortOrder" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "translationStatus" "TranslationStatus" NOT NULL DEFAULT 'OFFICIAL',
  ADD COLUMN IF NOT EXISTS "source" TEXT;

ALTER TABLE "AgendaEvent"
  ADD COLUMN IF NOT EXISTS "isActive" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "sortOrder" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "translationStatus" "TranslationStatus" NOT NULL DEFAULT 'OFFICIAL',
  ADD COLUMN IF NOT EXISTS "source" TEXT;

ALTER TABLE "MediaAsset" ADD COLUMN IF NOT EXISTS "source" TEXT;

ALTER TABLE "Document"
  ADD COLUMN IF NOT EXISTS "isActive" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "sortOrder" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "translationStatus" "TranslationStatus" NOT NULL DEFAULT 'OFFICIAL',
  ADD COLUMN IF NOT EXISTS "source" TEXT;

ALTER TABLE "CouncilMember"
  ADD COLUMN IF NOT EXISTS "translationStatus" "TranslationStatus" NOT NULL DEFAULT 'OFFICIAL',
  ADD COLUMN IF NOT EXISTS "source" TEXT;

ALTER TABLE "SessionPhoto" ADD COLUMN IF NOT EXISTS "source" TEXT;

ALTER TABLE "ExternalCompetition"
  ADD COLUMN IF NOT EXISTS "isActive" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "translationStatus" "TranslationStatus" NOT NULL DEFAULT 'OFFICIAL',
  ADD COLUMN IF NOT EXISTS "source" TEXT;

ALTER TABLE "GisCategory"
  ADD COLUMN IF NOT EXISTS "translationStatus" "TranslationStatus" NOT NULL DEFAULT 'OFFICIAL',
  ADD COLUMN IF NOT EXISTS "source" TEXT;

ALTER TABLE "GisPlace"
  ADD COLUMN IF NOT EXISTS "translationStatus" "TranslationStatus" NOT NULL DEFAULT 'OFFICIAL',
  ADD COLUMN IF NOT EXISTS "source" TEXT;
