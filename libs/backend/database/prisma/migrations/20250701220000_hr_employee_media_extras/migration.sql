-- Media folder/file lock + sharing
ALTER TABLE "hr_employee_media_folders"
  ADD COLUMN "is_locked" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "pin_hash" VARCHAR(255);

ALTER TABLE "hr_employee_media_files"
  ADD COLUMN "is_locked" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "pin_hash" VARCHAR(255);

CREATE TABLE "hr_employee_media_shares" (
  "id" UUID NOT NULL,
  "tenant_id" UUID NOT NULL,
  "owner_employee_id" UUID NOT NULL,
  "shared_with_employee_id" UUID NOT NULL,
  "folder_id" UUID,
  "file_id" UUID,
  "permission" VARCHAR(20) NOT NULL DEFAULT 'view',
  "created_by_user_id" UUID,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "hr_employee_media_shares_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "idx_hr_employee_media_shares_recipient"
  ON "hr_employee_media_shares"("tenant_id", "shared_with_employee_id");

CREATE INDEX "idx_hr_employee_media_shares_owner"
  ON "hr_employee_media_shares"("tenant_id", "owner_employee_id");

ALTER TABLE "hr_employee_media_shares"
  ADD CONSTRAINT "hr_employee_media_shares_tenant_id_fkey"
  FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "hr_employee_media_shares"
  ADD CONSTRAINT "hr_employee_media_shares_owner_employee_id_fkey"
  FOREIGN KEY ("owner_employee_id") REFERENCES "hr_employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "hr_employee_media_shares"
  ADD CONSTRAINT "hr_employee_media_shares_shared_with_employee_id_fkey"
  FOREIGN KEY ("shared_with_employee_id") REFERENCES "hr_employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "hr_employee_media_shares"
  ADD CONSTRAINT "hr_employee_media_shares_folder_id_fkey"
  FOREIGN KEY ("folder_id") REFERENCES "hr_employee_media_folders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "hr_employee_media_shares"
  ADD CONSTRAINT "hr_employee_media_shares_file_id_fkey"
  FOREIGN KEY ("file_id") REFERENCES "hr_employee_media_files"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "hr_employee_media_shares"
  ADD CONSTRAINT "hr_employee_media_shares_created_by_user_id_fkey"
  FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
