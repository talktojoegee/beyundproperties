-- CreateEnum
CREATE TYPE "AddonPeriodSource" AS ENUM ('trial', 'checkout', 'renew', 'admin_extend', 'admin_status');

-- AlterTable
ALTER TABLE "addon_subscriptions" ADD COLUMN "current_period_start" TIMESTAMPTZ(6);
ALTER TABLE "addon_subscriptions" ADD COLUMN "pending_actor_user_id" UUID;

-- CreateTable
CREATE TABLE "addon_subscription_periods" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "tenant_addon_id" UUID NOT NULL,
    "addon_subscription_id" UUID,
    "source" "AddonPeriodSource" NOT NULL,
    "starts_at" TIMESTAMPTZ(6) NOT NULL,
    "ends_at" TIMESTAMPTZ(6),
    "renewed_by_user_id" UUID,
    "renewed_by_admin_user_id" UUID,
    "renewed_by_email" VARCHAR(255),
    "renewed_by_name" VARCHAR(255),
    "note" VARCHAR(500),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "addon_subscription_periods_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_addon_subscription_periods_addon" ON "addon_subscription_periods"("tenant_addon_id", "starts_at");

-- CreateIndex
CREATE INDEX "idx_addon_subscription_periods_tenant" ON "addon_subscription_periods"("tenant_id");

-- AddForeignKey
ALTER TABLE "addon_subscription_periods" ADD CONSTRAINT "addon_subscription_periods_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "addon_subscription_periods" ADD CONSTRAINT "addon_subscription_periods_tenant_addon_id_fkey" FOREIGN KEY ("tenant_addon_id") REFERENCES "tenant_addons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "addon_subscription_periods" ADD CONSTRAINT "addon_subscription_periods_addon_subscription_id_fkey" FOREIGN KEY ("addon_subscription_id") REFERENCES "addon_subscriptions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "addon_subscription_periods" ADD CONSTRAINT "addon_subscription_periods_renewed_by_user_id_fkey" FOREIGN KEY ("renewed_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "addon_subscription_periods" ADD CONSTRAINT "addon_subscription_periods_renewed_by_admin_user_id_fkey" FOREIGN KEY ("renewed_by_admin_user_id") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Backfill current paid period start from activation/install timestamps
UPDATE "addon_subscriptions" AS s
SET "current_period_start" = COALESCE(ta."activated_at", ta."installed_at")
FROM "tenant_addons" AS ta
WHERE s."tenant_addon_id" = ta."id"
  AND s."current_period_end" IS NOT NULL
  AND s."current_period_start" IS NULL;

-- Seed a current-period row for existing entitlements so ops can see start/end immediately
INSERT INTO "addon_subscription_periods" (
    "id",
    "tenant_id",
    "tenant_addon_id",
    "addon_subscription_id",
    "source",
    "starts_at",
    "ends_at",
    "renewed_by_name",
    "note",
    "created_at"
)
SELECT
    gen_random_uuid(),
    ta."tenant_id",
    ta."id",
    s."id",
    CASE
        WHEN ta."status" = 'trial' THEN 'trial'::"AddonPeriodSource"
        WHEN s."current_period_end" IS NOT NULL THEN 'checkout'::"AddonPeriodSource"
        ELSE 'trial'::"AddonPeriodSource"
    END,
    COALESCE(s."current_period_start", ta."activated_at", ta."installed_at"),
    COALESCE(s."current_period_end", ta."trial_ends_at", ta."grace_ends_at"),
    'Workspace',
    'Backfilled from current entitlement',
    COALESCE(ta."activated_at", ta."installed_at")
FROM "tenant_addons" AS ta
LEFT JOIN "addon_subscriptions" AS s ON s."tenant_addon_id" = ta."id";
