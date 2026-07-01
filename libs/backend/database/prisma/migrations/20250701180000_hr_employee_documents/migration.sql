-- Deduplicate active employees sharing the same email within a tenant
WITH ranked_email AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY tenant_id, lower(email)
      ORDER BY (user_id IS NOT NULL) DESC, updated_at DESC, created_at ASC
    ) AS rn
  FROM hr_employees
  WHERE deleted_at IS NULL
    AND email IS NOT NULL
)
UPDATE hr_employees AS e
SET deleted_at = NOW()
FROM ranked_email AS r
WHERE e.id = r.id
  AND r.rn > 1;

-- Deduplicate active employees sharing the same user within a tenant
WITH ranked_user AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY tenant_id, user_id
      ORDER BY updated_at DESC, created_at ASC
    ) AS rn
  FROM hr_employees
  WHERE deleted_at IS NULL
    AND user_id IS NOT NULL
)
UPDATE hr_employees AS e
SET deleted_at = NOW()
FROM ranked_user AS r
WHERE e.id = r.id
  AND r.rn > 1;

CREATE TYPE "HrEmployeeDocumentType" AS ENUM ('profile_picture', 'resume', 'document');

CREATE TABLE "hr_employee_documents" (
  "id" UUID NOT NULL,
  "tenant_id" UUID NOT NULL,
  "employee_id" UUID NOT NULL,
  "type" "HrEmployeeDocumentType" NOT NULL,
  "file_name" VARCHAR(255) NOT NULL,
  "file_path" VARCHAR(500) NOT NULL,
  "mime_type" VARCHAR(100),
  "file_size" INTEGER,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,

  CONSTRAINT "hr_employee_documents_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "uq_hr_employees_tenant_user"
  ON "hr_employees"("tenant_id", "user_id")
  WHERE "user_id" IS NOT NULL AND "deleted_at" IS NULL;

CREATE UNIQUE INDEX "uq_hr_employees_tenant_email"
  ON "hr_employees"("tenant_id", lower("email"))
  WHERE "email" IS NOT NULL AND "deleted_at" IS NULL;

CREATE UNIQUE INDEX "uq_hr_employee_documents_employee_type"
  ON "hr_employee_documents"("employee_id", "type");

CREATE INDEX "idx_hr_employee_documents_tenant"
  ON "hr_employee_documents"("tenant_id");

CREATE INDEX "idx_hr_employee_documents_employee"
  ON "hr_employee_documents"("employee_id");

ALTER TABLE "hr_employee_documents"
  ADD CONSTRAINT "hr_employee_documents_tenant_id_fkey"
  FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "hr_employee_documents"
  ADD CONSTRAINT "hr_employee_documents_employee_id_fkey"
  FOREIGN KEY ("employee_id") REFERENCES "hr_employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;
