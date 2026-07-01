ALTER TABLE "hr_leave_applications"
  ADD COLUMN "approved_by_user_id" UUID;

ALTER TABLE "hr_leave_applications"
  ADD CONSTRAINT "hr_leave_applications_approved_by_user_id_fkey"
  FOREIGN KEY ("approved_by_user_id") REFERENCES "users"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "hr_public_holidays" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "date" DATE NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "hr_public_holidays_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "uq_hr_public_holidays_tenant_date_name"
  ON "hr_public_holidays"("tenant_id", "date", "name");
CREATE INDEX "idx_hr_public_holidays_tenant_date"
  ON "hr_public_holidays"("tenant_id", "date");

ALTER TABLE "hr_public_holidays"
  ADD CONSTRAINT "hr_public_holidays_tenant_id_fkey"
  FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
