-- Content Creator AI Writer requires draft+ permission; read_only blocked generation by default.
ALTER TABLE "creator_settings" ALTER COLUMN "ai_permission_level" SET DEFAULT 'draft';

UPDATE "creator_settings"
SET "ai_permission_level" = 'draft'
WHERE "ai_permission_level" = 'read_only';
