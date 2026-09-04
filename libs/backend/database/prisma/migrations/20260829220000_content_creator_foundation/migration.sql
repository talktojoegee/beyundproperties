-- CreateEnum
CREATE TYPE "CreatorSocialPlatform" AS ENUM ('facebook', 'instagram', 'linkedin', 'x', 'tiktok', 'youtube', 'threads', 'pinterest', 'bluesky');

-- CreateEnum
CREATE TYPE "CreatorSocialAccountStatus" AS ENUM ('pending', 'connected', 'expired', 'disconnected', 'error');

-- CreateEnum
CREATE TYPE "CreatorPostStatus" AS ENUM ('draft', 'pending_review', 'approved', 'scheduled', 'publishing', 'published', 'failed', 'cancelled');

-- CreateEnum
CREATE TYPE "CreatorPublishJobStatus" AS ENUM ('pending', 'validating', 'queued', 'processing', 'completed', 'failed', 'retrying', 'dead_letter');

-- CreateEnum
CREATE TYPE "CreatorAuditAction" AS ENUM ('account_connected', 'account_disconnected', 'account_refreshed', 'post_created', 'post_updated', 'post_scheduled', 'post_published', 'post_failed', 'settings_updated', 'brand_kit_updated', 'oauth_started', 'oauth_completed', 'oauth_failed');

-- CreateTable
CREATE TABLE "creator_settings" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "timezone" VARCHAR(64) NOT NULL DEFAULT 'Africa/Lagos',
    "onboarding_step" INTEGER NOT NULL DEFAULT 0,
    "onboarding_completed_at" TIMESTAMPTZ(6),
    "feature_flags" JSONB NOT NULL DEFAULT '{}',
    "ai_permission_level" VARCHAR(32) NOT NULL DEFAULT 'read_only',
    "default_brand_kit_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "creator_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "creator_brand_kits" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL DEFAULT 'Default',
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "voice" JSONB NOT NULL DEFAULT '{}',
    "colors" JSONB NOT NULL DEFAULT '[]',
    "fonts" JSONB NOT NULL DEFAULT '{}',
    "logos" JSONB NOT NULL DEFAULT '{}',
    "content_rules" JSONB NOT NULL DEFAULT '{}',
    "templates" JSONB NOT NULL DEFAULT '[]',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "creator_brand_kits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "creator_social_accounts" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "platform" "CreatorSocialPlatform" NOT NULL,
    "external_account_id" VARCHAR(255) NOT NULL,
    "username" VARCHAR(255),
    "display_name" VARCHAR(255),
    "profile_image_url" VARCHAR(500),
    "status" "CreatorSocialAccountStatus" NOT NULL DEFAULT 'pending',
    "health_score" INTEGER,
    "health_message" VARCHAR(500),
    "access_token_enc" TEXT,
    "refresh_token_enc" TEXT,
    "token_expires_at" TIMESTAMPTZ(6),
    "scopes" JSONB NOT NULL DEFAULT '[]',
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "brand_kit_id" UUID,
    "connected_by_membership_id" UUID,
    "connected_at" TIMESTAMPTZ(6),
    "last_synced_at" TIMESTAMPTZ(6),
    "disconnected_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "creator_social_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "creator_social_account_groups" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "description" VARCHAR(500),
    "color" VARCHAR(32),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "creator_social_account_groups_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "creator_social_account_group_members" (
    "id" UUID NOT NULL,
    "group_id" UUID NOT NULL,
    "account_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "creator_social_account_group_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "creator_posts" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "title" VARCHAR(255),
    "status" "CreatorPostStatus" NOT NULL DEFAULT 'draft',
    "content_type" VARCHAR(32) NOT NULL DEFAULT 'post',
    "scheduled_at" TIMESTAMPTZ(6),
    "published_at" TIMESTAMPTZ(6),
    "created_by_membership_id" UUID,
    "idempotency_key" VARCHAR(64),
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "creator_posts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "creator_post_variants" (
    "id" UUID NOT NULL,
    "post_id" UUID NOT NULL,
    "platform" "CreatorSocialPlatform" NOT NULL,
    "caption" TEXT,
    "hook" TEXT,
    "hashtags" JSONB NOT NULL DEFAULT '[]',
    "platform_settings" JSONB NOT NULL DEFAULT '{}',
    "content_score" INTEGER,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "creator_post_variants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "creator_post_media" (
    "id" UUID NOT NULL,
    "variant_id" UUID NOT NULL,
    "media_asset_id" UUID,
    "url" VARCHAR(500),
    "mime_type" VARCHAR(120),
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "creator_post_media_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "creator_post_targets" (
    "id" UUID NOT NULL,
    "post_id" UUID NOT NULL,
    "account_id" UUID NOT NULL,
    "platform" "CreatorSocialPlatform" NOT NULL,
    "status" "CreatorPostStatus" NOT NULL DEFAULT 'draft',
    "external_post_id" VARCHAR(255),
    "error_message" TEXT,
    "published_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "creator_post_targets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "creator_publish_jobs" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "post_id" UUID NOT NULL,
    "target_id" UUID,
    "account_id" UUID NOT NULL,
    "status" "CreatorPublishJobStatus" NOT NULL DEFAULT 'pending',
    "attempt_count" INTEGER NOT NULL DEFAULT 0,
    "max_attempts" INTEGER NOT NULL DEFAULT 5,
    "idempotency_key" VARCHAR(64) NOT NULL,
    "scheduled_for" TIMESTAMPTZ(6),
    "started_at" TIMESTAMPTZ(6),
    "completed_at" TIMESTAMPTZ(6),
    "last_error" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "creator_publish_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "creator_oauth_states" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "membership_id" UUID NOT NULL,
    "platform" "CreatorSocialPlatform" NOT NULL,
    "state_nonce" VARCHAR(64) NOT NULL,
    "redirect_uri" VARCHAR(500),
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "creator_oauth_states_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "creator_audit_logs" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "membership_id" UUID,
    "action" "CreatorAuditAction" NOT NULL,
    "resource_type" VARCHAR(64) NOT NULL,
    "resource_id" VARCHAR(64),
    "details" JSONB NOT NULL DEFAULT '{}',
    "ip_address" VARCHAR(45),
    "user_agent" VARCHAR(500),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "creator_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "creator_settings_tenant_id_key" ON "creator_settings"("tenant_id");

-- CreateIndex
CREATE INDEX "idx_creator_brand_kits_tenant_default" ON "creator_brand_kits"("tenant_id", "is_default");

-- CreateIndex
CREATE UNIQUE INDEX "uq_creator_social_account" ON "creator_social_accounts"("tenant_id", "platform", "external_account_id");

-- CreateIndex
CREATE INDEX "idx_creator_social_accounts_tenant_platform" ON "creator_social_accounts"("tenant_id", "platform", "status");

-- CreateIndex
CREATE UNIQUE INDEX "uq_creator_social_account_group_name" ON "creator_social_account_groups"("tenant_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "uq_creator_social_account_group_member" ON "creator_social_account_group_members"("group_id", "account_id");

-- CreateIndex
CREATE INDEX "idx_creator_posts_tenant_status_scheduled" ON "creator_posts"("tenant_id", "status", "scheduled_at");

-- CreateIndex
CREATE UNIQUE INDEX "uq_creator_post_variant" ON "creator_post_variants"("post_id", "platform", "version");

-- CreateIndex
CREATE INDEX "idx_creator_post_media_variant_sort" ON "creator_post_media"("variant_id", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "uq_creator_post_target" ON "creator_post_targets"("post_id", "account_id");

-- CreateIndex
CREATE INDEX "idx_creator_post_targets_account_status" ON "creator_post_targets"("account_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "uq_creator_publish_job_idempotency" ON "creator_publish_jobs"("idempotency_key");

-- CreateIndex
CREATE INDEX "idx_creator_publish_jobs_tenant_status" ON "creator_publish_jobs"("tenant_id", "status", "scheduled_for");

-- CreateIndex
CREATE UNIQUE INDEX "creator_oauth_states_state_nonce_key" ON "creator_oauth_states"("state_nonce");

-- CreateIndex
CREATE INDEX "idx_creator_oauth_states_expires" ON "creator_oauth_states"("expires_at");

-- CreateIndex
CREATE INDEX "idx_creator_audit_logs_tenant_created" ON "creator_audit_logs"("tenant_id", "created_at" DESC);

-- AddForeignKey
ALTER TABLE "creator_settings" ADD CONSTRAINT "creator_settings_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_brand_kits" ADD CONSTRAINT "creator_brand_kits_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_social_accounts" ADD CONSTRAINT "creator_social_accounts_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_social_accounts" ADD CONSTRAINT "creator_social_accounts_brand_kit_id_fkey" FOREIGN KEY ("brand_kit_id") REFERENCES "creator_brand_kits"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_social_account_groups" ADD CONSTRAINT "creator_social_account_groups_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_social_account_group_members" ADD CONSTRAINT "creator_social_account_group_members_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "creator_social_account_groups"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_social_account_group_members" ADD CONSTRAINT "creator_social_account_group_members_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "creator_social_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_posts" ADD CONSTRAINT "creator_posts_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_post_variants" ADD CONSTRAINT "creator_post_variants_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "creator_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_post_media" ADD CONSTRAINT "creator_post_media_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "creator_post_variants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_post_targets" ADD CONSTRAINT "creator_post_targets_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "creator_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_post_targets" ADD CONSTRAINT "creator_post_targets_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "creator_social_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_publish_jobs" ADD CONSTRAINT "creator_publish_jobs_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_publish_jobs" ADD CONSTRAINT "creator_publish_jobs_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "creator_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_publish_jobs" ADD CONSTRAINT "creator_publish_jobs_target_id_fkey" FOREIGN KEY ("target_id") REFERENCES "creator_post_targets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_publish_jobs" ADD CONSTRAINT "creator_publish_jobs_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "creator_social_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_audit_logs" ADD CONSTRAINT "creator_audit_logs_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
