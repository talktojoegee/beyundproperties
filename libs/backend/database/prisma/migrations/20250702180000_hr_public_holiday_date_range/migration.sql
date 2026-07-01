ALTER TABLE "hr_public_holidays" RENAME COLUMN "date" TO "start_date";

ALTER TABLE "hr_public_holidays" ADD COLUMN "end_date" DATE;

UPDATE "hr_public_holidays" SET "end_date" = "start_date" WHERE "end_date" IS NULL;

ALTER TABLE "hr_public_holidays" ALTER COLUMN "end_date" SET NOT NULL;

DROP INDEX IF EXISTS "uq_hr_public_holidays_tenant_date_name";
DROP INDEX IF EXISTS "idx_hr_public_holidays_tenant_date";

CREATE UNIQUE INDEX "uq_hr_public_holidays_tenant_name_start_end"
  ON "hr_public_holidays"("tenant_id", "name", "start_date", "end_date");
CREATE INDEX "idx_hr_public_holidays_tenant_start"
  ON "hr_public_holidays"("tenant_id", "start_date");
