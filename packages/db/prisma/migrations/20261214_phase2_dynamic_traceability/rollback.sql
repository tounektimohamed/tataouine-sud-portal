-- Rollback réversible Phase 2
DROP TABLE IF EXISTS "PageRevision";
DROP TABLE IF EXISTS "UiTranslation";

ALTER TABLE "SiteSetting" DROP COLUMN IF EXISTS "source";
ALTER TABLE "Page" DROP COLUMN IF EXISTS "previewToken", DROP COLUMN IF EXISTS "source", DROP COLUMN IF EXISTS "translationStatus";
ALTER TABLE "NewsArticle" DROP COLUMN IF EXISTS "source", DROP COLUMN IF EXISTS "translationStatus", DROP COLUMN IF EXISTS "sortOrder", DROP COLUMN IF EXISTS "isActive";
ALTER TABLE "AgendaEvent" DROP COLUMN IF EXISTS "source", DROP COLUMN IF EXISTS "translationStatus", DROP COLUMN IF EXISTS "sortOrder", DROP COLUMN IF EXISTS "isActive";
ALTER TABLE "MediaAsset" DROP COLUMN IF EXISTS "source";
ALTER TABLE "Document" DROP COLUMN IF EXISTS "source", DROP COLUMN IF EXISTS "translationStatus", DROP COLUMN IF EXISTS "sortOrder", DROP COLUMN IF EXISTS "isActive";
ALTER TABLE "CouncilMember" DROP COLUMN IF EXISTS "source", DROP COLUMN IF EXISTS "translationStatus";
ALTER TABLE "SessionPhoto" DROP COLUMN IF EXISTS "source";
ALTER TABLE "ExternalCompetition" DROP COLUMN IF EXISTS "source", DROP COLUMN IF EXISTS "translationStatus", DROP COLUMN IF EXISTS "isActive";
ALTER TABLE "GisCategory" DROP COLUMN IF EXISTS "source", DROP COLUMN IF EXISTS "translationStatus";
ALTER TABLE "GisPlace" DROP COLUMN IF EXISTS "source", DROP COLUMN IF EXISTS "translationStatus";

DROP TYPE IF EXISTS "TranslationStatus";
