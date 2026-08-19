-- CreateEnum
CREATE TYPE "ModelProviderStatus" AS ENUM ('Active', 'Inactive');

-- CreateEnum
CREATE TYPE "AdminAuditOutcome" AS ENUM ('success', 'failure');

-- CreateEnum
CREATE TYPE "ModelRegistryStatus" AS ENUM ('Active', 'Inactive');

-- CreateEnum
CREATE TYPE "ModelFeatureDomain" AS ENUM ('Image', 'Video', 'Voice', 'Audio');

-- AlterTable
ALTER TABLE "accounting_journal_entries" ALTER COLUMN "posted_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "payroll_runs" ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "payroll_salary_structure_components" ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "payroll_salary_structures" ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "payroll_settings" ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "payroll_statutory_deductions" ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "payroll_tax_bands" ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "payroll_tax_reliefs" ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "project_task_assignees" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "property_images" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "property_owners" ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "property_status_options" ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "updated_at" DROP DEFAULT;

-- CreateTable
CREATE TABLE "model_providers" (
    "id" UUID NOT NULL,
    "provider_name" VARCHAR(255) NOT NULL,
    "base_url" VARCHAR(500) NOT NULL,
    "api_key" TEXT NOT NULL,
    "status" "ModelProviderStatus" NOT NULL DEFAULT 'Active',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "model_providers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_audit_trail_logs" (
    "id" UUID NOT NULL,
    "actor_user_id" UUID,
    "action" VARCHAR(120) NOT NULL,
    "entity_type" VARCHAR(80) NOT NULL,
    "entity_id" UUID,
    "summary" TEXT NOT NULL,
    "outcome" "AdminAuditOutcome" NOT NULL DEFAULT 'success',
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "ip_address" VARCHAR(45),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_audit_trail_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "model_resolutions" (
    "id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "resolution" VARCHAR(32) NOT NULL,
    "status" "ModelRegistryStatus" NOT NULL DEFAULT 'Active',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "model_resolutions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "model_aspect_ratios" (
    "id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "ratio" VARCHAR(16) NOT NULL,
    "usage" VARCHAR(255),
    "status" "ModelRegistryStatus" NOT NULL DEFAULT 'Active',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "model_aspect_ratios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "model_features" (
    "id" UUID NOT NULL,
    "domain" "ModelFeatureDomain" NOT NULL,
    "feature_name" VARCHAR(120) NOT NULL,
    "status" "ModelRegistryStatus" NOT NULL DEFAULT 'Active',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "model_features_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "model_families" (
    "id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "domain" "ModelFeatureDomain" NOT NULL,
    "status" "ModelRegistryStatus" NOT NULL DEFAULT 'Active',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "model_families_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "model_registry_entries" (
    "id" UUID NOT NULL,
    "display_name" VARCHAR(255) NOT NULL,
    "provider_model_id" VARCHAR(255) NOT NULL,
    "domain" "ModelFeatureDomain" NOT NULL,
    "feature_name" VARCHAR(120) NOT NULL,
    "provider_id" UUID,
    "family_id" UUID,
    "fallback_model_id" UUID,
    "resolution_ids" JSONB NOT NULL DEFAULT '[]',
    "max_resolution" VARCHAR(32),
    "max_duration_sec" INTEGER NOT NULL DEFAULT 0,
    "credits_per_gen" DECIMAL(12,4) NOT NULL DEFAULT 0,
    "provider_cost_usd" DECIMAL(12,4) NOT NULL DEFAULT 0,
    "avg_gen_time_sec" INTEGER NOT NULL DEFAULT 60,
    "reference" VARCHAR(500),
    "status" "ModelRegistryStatus" NOT NULL DEFAULT 'Active',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "model_registry_entries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_model_providers_status" ON "model_providers"("status");

-- CreateIndex
CREATE INDEX "idx_admin_audit_trail_logs_actor" ON "admin_audit_trail_logs"("actor_user_id");

-- CreateIndex
CREATE INDEX "idx_admin_audit_trail_logs_entity" ON "admin_audit_trail_logs"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "idx_admin_audit_trail_logs_created_at" ON "admin_audit_trail_logs"("created_at");

-- CreateIndex
CREATE INDEX "idx_model_resolutions_status" ON "model_resolutions"("status");

-- CreateIndex
CREATE INDEX "idx_model_aspect_ratios_status" ON "model_aspect_ratios"("status");

-- CreateIndex
CREATE INDEX "idx_model_features_status" ON "model_features"("status");

-- CreateIndex
CREATE UNIQUE INDEX "uq_model_features_domain_name" ON "model_features"("domain", "feature_name");

-- CreateIndex
CREATE INDEX "idx_model_families_status" ON "model_families"("status");

-- CreateIndex
CREATE UNIQUE INDEX "uq_model_families_domain_name" ON "model_families"("domain", "name");

-- CreateIndex
CREATE INDEX "idx_model_registry_entries_domain" ON "model_registry_entries"("domain");

-- CreateIndex
CREATE INDEX "idx_model_registry_entries_status" ON "model_registry_entries"("status");

-- CreateIndex
CREATE INDEX "idx_model_registry_entries_feature" ON "model_registry_entries"("feature_name");

-- CreateIndex
CREATE INDEX "idx_hr_employees_tenant_email" ON "hr_employees"("tenant_id", "email");

-- AddForeignKey
ALTER TABLE "admin_audit_trail_logs" ADD CONSTRAINT "admin_audit_trail_logs_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "model_registry_entries" ADD CONSTRAINT "model_registry_entries_provider_id_fkey" FOREIGN KEY ("provider_id") REFERENCES "model_providers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "model_registry_entries" ADD CONSTRAINT "model_registry_entries_family_id_fkey" FOREIGN KEY ("family_id") REFERENCES "model_families"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "model_registry_entries" ADD CONSTRAINT "model_registry_entries_fallback_model_id_fkey" FOREIGN KEY ("fallback_model_id") REFERENCES "model_registry_entries"("id") ON DELETE SET NULL ON UPDATE CASCADE;
