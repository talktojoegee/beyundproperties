-- CreateEnum
CREATE TYPE "creator_generation_status" AS ENUM ('pending', 'submitted', 'processing', 'completed', 'failed', 'cancelled');

-- CreateTable
CREATE TABLE "creator_generation_jobs" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "membership_id" UUID,
    "registry_entry_id" UUID NOT NULL,
    "model_key" VARCHAR(80) NOT NULL,
    "domain" "ModelFeatureDomain" NOT NULL,
    "feature_name" VARCHAR(120) NOT NULL,
    "status" "creator_generation_status" NOT NULL DEFAULT 'pending',
    "provider_name" VARCHAR(64) NOT NULL DEFAULT 'PoYo',
    "external_task_id" VARCHAR(255),
    "input" JSONB NOT NULL DEFAULT '{}',
    "output_media_asset_id" UUID,
    "credits_charged" DECIMAL(12,4),
    "error_message" TEXT,
    "webhook_received_at" TIMESTAMPTZ(6),
    "completed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "creator_generation_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_creator_generation_jobs_tenant_status" ON "creator_generation_jobs"("tenant_id", "status");

-- CreateIndex
CREATE INDEX "idx_creator_generation_jobs_external_task" ON "creator_generation_jobs"("external_task_id");

-- AddForeignKey
ALTER TABLE "creator_generation_jobs" ADD CONSTRAINT "creator_generation_jobs_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_generation_jobs" ADD CONSTRAINT "creator_generation_jobs_registry_entry_id_fkey" FOREIGN KEY ("registry_entry_id") REFERENCES "model_registry_entries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_generation_jobs" ADD CONSTRAINT "creator_generation_jobs_output_media_asset_id_fkey" FOREIGN KEY ("output_media_asset_id") REFERENCES "tenant_media_files"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TYPE "CreatorAuditAction" ADD VALUE IF NOT EXISTS 'studio_generation_submitted';
ALTER TYPE "CreatorAuditAction" ADD VALUE IF NOT EXISTS 'studio_generation_completed';
