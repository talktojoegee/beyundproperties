-- Post-level provider metrics (impressions, reach) for SOCIAL_ANALYTICS sync
ALTER TABLE "creator_post_targets" ADD COLUMN IF NOT EXISTS "metrics" JSONB NOT NULL DEFAULT '{}';

ALTER TYPE "CreatorAuditAction" ADD VALUE IF NOT EXISTS 'automation_executed';
ALTER TYPE "CreatorAuditAction" ADD VALUE IF NOT EXISTS 'analytics_synced';
