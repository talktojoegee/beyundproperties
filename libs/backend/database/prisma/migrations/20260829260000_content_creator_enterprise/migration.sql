-- Content Creator enterprise: campaigns, automations, approval workflow support

ALTER TYPE "CreatorAuditAction" ADD VALUE IF NOT EXISTS 'post_submitted_for_review';
ALTER TYPE "CreatorAuditAction" ADD VALUE IF NOT EXISTS 'post_approved';
ALTER TYPE "CreatorAuditAction" ADD VALUE IF NOT EXISTS 'post_rejected';
ALTER TYPE "CreatorAuditAction" ADD VALUE IF NOT EXISTS 'campaign_created';
ALTER TYPE "CreatorAuditAction" ADD VALUE IF NOT EXISTS 'campaign_updated';
ALTER TYPE "CreatorAuditAction" ADD VALUE IF NOT EXISTS 'automation_created';
ALTER TYPE "CreatorAuditAction" ADD VALUE IF NOT EXISTS 'automation_updated';

CREATE TYPE "CreatorCampaignStatus" AS ENUM ('draft', 'active', 'paused', 'completed', 'archived');
CREATE TYPE "CreatorAutomationTrigger" AS ENUM ('engagement_keyword', 'engagement_comment', 'post_published');
CREATE TYPE "CreatorAutomationAction" AS ENUM ('send_dm', 'reply_comment', 'notify_team');

CREATE TABLE "creator_campaigns" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenant_id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "description" VARCHAR(500),
    "objective" VARCHAR(120),
    "status" "CreatorCampaignStatus" NOT NULL DEFAULT 'draft',
    "starts_at" TIMESTAMPTZ(6),
    "ends_at" TIMESTAMPTZ(6),
    "color" VARCHAR(32),
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "creator_campaigns_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "creator_automations" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenant_id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "description" VARCHAR(500),
    "trigger_type" "CreatorAutomationTrigger" NOT NULL,
    "action_type" "CreatorAutomationAction" NOT NULL,
    "conditions" JSONB NOT NULL DEFAULT '{}',
    "action_config" JSONB NOT NULL DEFAULT '{}',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "creator_automations_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "creator_posts" ADD COLUMN "campaign_id" UUID;

CREATE UNIQUE INDEX "uq_creator_campaign_name" ON "creator_campaigns"("tenant_id", "name");
CREATE INDEX "idx_creator_campaigns_tenant_status" ON "creator_campaigns"("tenant_id", "status");
CREATE INDEX "idx_creator_automations_tenant_active" ON "creator_automations"("tenant_id", "is_active");
CREATE INDEX "idx_creator_posts_tenant_campaign" ON "creator_posts"("tenant_id", "campaign_id");

ALTER TABLE "creator_campaigns" ADD CONSTRAINT "creator_campaigns_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "creator_automations" ADD CONSTRAINT "creator_automations_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "creator_posts" ADD CONSTRAINT "creator_posts_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "creator_campaigns"("id") ON DELETE SET NULL ON UPDATE CASCADE;
