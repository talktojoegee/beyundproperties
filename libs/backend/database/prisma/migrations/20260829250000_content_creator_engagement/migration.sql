-- CreateEnum
CREATE TYPE "CreatorEngagementType" AS ENUM ('comment', 'mention', 'dm', 'reply');

-- CreateEnum
CREATE TYPE "CreatorEngagementStatus" AS ENUM ('unread', 'read', 'replied', 'archived', 'hidden');

-- AlterEnum
ALTER TYPE "CreatorAuditAction" ADD VALUE IF NOT EXISTS 'engagement_synced';
ALTER TYPE "CreatorAuditAction" ADD VALUE IF NOT EXISTS 'engagement_replied';
ALTER TYPE "CreatorAuditAction" ADD VALUE IF NOT EXISTS 'engagement_read';

-- CreateTable
CREATE TABLE "creator_engagement_items" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "account_id" UUID NOT NULL,
    "platform" "CreatorSocialPlatform" NOT NULL,
    "post_id" UUID,
    "type" "CreatorEngagementType" NOT NULL,
    "status" "CreatorEngagementStatus" NOT NULL DEFAULT 'unread',
    "external_id" VARCHAR(255) NOT NULL,
    "external_post_id" VARCHAR(255),
    "parent_external_id" VARCHAR(255),
    "author_name" VARCHAR(255),
    "author_username" VARCHAR(255),
    "author_external_id" VARCHAR(255),
    "author_avatar_url" VARCHAR(500),
    "message" TEXT NOT NULL,
    "reply_message" TEXT,
    "replied_at" TIMESTAMPTZ(6),
    "replied_by_membership_id" UUID,
    "read_at" TIMESTAMPTZ(6),
    "external_created_at" TIMESTAMPTZ(6) NOT NULL,
    "synced_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "creator_engagement_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "uq_creator_engagement_external" ON "creator_engagement_items"("tenant_id", "account_id", "external_id");

-- CreateIndex
CREATE INDEX "idx_creator_engagement_tenant_status" ON "creator_engagement_items"("tenant_id", "status", "external_created_at" DESC);

-- CreateIndex
CREATE INDEX "idx_creator_engagement_tenant_platform" ON "creator_engagement_items"("tenant_id", "platform", "type");

-- AddForeignKey
ALTER TABLE "creator_engagement_items" ADD CONSTRAINT "creator_engagement_items_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_engagement_items" ADD CONSTRAINT "creator_engagement_items_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "creator_social_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_engagement_items" ADD CONSTRAINT "creator_engagement_items_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "creator_posts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
