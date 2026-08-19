-- Allow central media shares to target HR employees without platform accounts
ALTER TABLE "tenant_media_shares"
  ALTER COLUMN "shared_with_membership_id" DROP NOT NULL;

ALTER TABLE "tenant_media_shares"
  ADD COLUMN "shared_with_employee_id" UUID;

CREATE INDEX "idx_tenant_media_shares_employee_recipient"
  ON "tenant_media_shares"("tenant_id", "shared_with_employee_id");

ALTER TABLE "tenant_media_shares"
  ADD CONSTRAINT "tenant_media_shares_shared_with_employee_id_fkey"
  FOREIGN KEY ("shared_with_employee_id")
  REFERENCES "hr_employees"("id")
  ON DELETE CASCADE
  ON UPDATE CASCADE;
