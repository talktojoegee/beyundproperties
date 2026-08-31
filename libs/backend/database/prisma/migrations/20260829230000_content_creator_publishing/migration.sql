-- CreateTable
CREATE TABLE "creator_schedule_slots" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "platform" "CreatorSocialPlatform",
    "account_id" UUID,
    "label" VARCHAR(120),
    "day_of_week" INTEGER NOT NULL,
    "time_local" VARCHAR(5) NOT NULL,
    "timezone" VARCHAR(64) NOT NULL DEFAULT 'Africa/Lagos',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 100,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "creator_schedule_slots_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_creator_schedule_slots_tenant_day" ON "creator_schedule_slots"("tenant_id", "is_active", "day_of_week");

-- AddForeignKey
ALTER TABLE "creator_schedule_slots" ADD CONSTRAINT "creator_schedule_slots_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_schedule_slots" ADD CONSTRAINT "creator_schedule_slots_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "creator_social_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
