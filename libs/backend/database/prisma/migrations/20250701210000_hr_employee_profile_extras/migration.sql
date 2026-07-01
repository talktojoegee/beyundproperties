CREATE TYPE "HrLeaveApplicationStatus" AS ENUM ('pending', 'approved', 'rejected', 'cancelled');

CREATE TABLE "hr_employee_media_folders" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "employee_id" UUID NOT NULL,
    "parent_id" UUID,
    "name" VARCHAR(255) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "hr_employee_media_folders_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "hr_employee_media_files" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "employee_id" UUID NOT NULL,
    "folder_id" UUID,
    "uploaded_by_user_id" UUID,
    "file_name" VARCHAR(255) NOT NULL,
    "file_path" VARCHAR(500) NOT NULL,
    "mime_type" VARCHAR(100),
    "file_size" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "hr_employee_media_files_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "hr_leave_applications" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "employee_id" UUID NOT NULL,
    "leave_type" VARCHAR(100) NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "days" DECIMAL(5,1) NOT NULL,
    "status" "HrLeaveApplicationStatus" NOT NULL DEFAULT 'pending',
    "reason" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "hr_leave_applications_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "hr_payslips" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "employee_id" UUID NOT NULL,
    "period_start" DATE NOT NULL,
    "period_end" DATE NOT NULL,
    "pay_date" DATE NOT NULL,
    "gross_amount" DECIMAL(12,2) NOT NULL,
    "net_amount" DECIMAL(12,2) NOT NULL,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'NGN',
    "status" VARCHAR(50) NOT NULL DEFAULT 'paid',
    "reference" VARCHAR(100),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "hr_payslips_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "uq_hr_employee_media_folders_employee_parent_name" ON "hr_employee_media_folders"("employee_id", "parent_id", "name");
CREATE INDEX "idx_hr_employee_media_folders_employee" ON "hr_employee_media_folders"("tenant_id", "employee_id");
CREATE INDEX "idx_hr_employee_media_files_employee_folder" ON "hr_employee_media_files"("tenant_id", "employee_id", "folder_id");
CREATE INDEX "idx_hr_leave_applications_employee" ON "hr_leave_applications"("tenant_id", "employee_id", "created_at");
CREATE INDEX "idx_hr_payslips_employee" ON "hr_payslips"("tenant_id", "employee_id", "pay_date");

ALTER TABLE "hr_employee_media_folders" ADD CONSTRAINT "hr_employee_media_folders_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "hr_employee_media_folders" ADD CONSTRAINT "hr_employee_media_folders_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "hr_employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "hr_employee_media_folders" ADD CONSTRAINT "hr_employee_media_folders_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "hr_employee_media_folders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "hr_employee_media_files" ADD CONSTRAINT "hr_employee_media_files_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "hr_employee_media_files" ADD CONSTRAINT "hr_employee_media_files_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "hr_employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "hr_employee_media_files" ADD CONSTRAINT "hr_employee_media_files_folder_id_fkey" FOREIGN KEY ("folder_id") REFERENCES "hr_employee_media_folders"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "hr_employee_media_files" ADD CONSTRAINT "hr_employee_media_files_uploaded_by_user_id_fkey" FOREIGN KEY ("uploaded_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "hr_leave_applications" ADD CONSTRAINT "hr_leave_applications_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "hr_leave_applications" ADD CONSTRAINT "hr_leave_applications_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "hr_employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "hr_payslips" ADD CONSTRAINT "hr_payslips_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "hr_payslips" ADD CONSTRAINT "hr_payslips_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "hr_employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;
