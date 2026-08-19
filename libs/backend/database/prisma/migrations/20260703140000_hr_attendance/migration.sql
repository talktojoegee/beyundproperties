-- CreateEnum
CREATE TYPE "HrAttendanceEntryStatus" AS ENUM ('open', 'closed');

-- CreateTable
CREATE TABLE "hr_attendance_entries" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "employee_id" UUID NOT NULL,
    "work_date" DATE NOT NULL,
    "clock_in_at" TIMESTAMPTZ(6) NOT NULL,
    "clock_out_at" TIMESTAMPTZ(6),
    "status" "HrAttendanceEntryStatus" NOT NULL DEFAULT 'open',
    "notes" VARCHAR(500),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "hr_attendance_entries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_hr_attendance_entries_tenant" ON "hr_attendance_entries"("tenant_id");

-- CreateIndex
CREATE INDEX "idx_hr_attendance_entries_employee_date" ON "hr_attendance_entries"("employee_id", "work_date");

-- CreateIndex
CREATE INDEX "idx_hr_attendance_entries_employee_status" ON "hr_attendance_entries"("tenant_id", "employee_id", "status");

-- AddForeignKey
ALTER TABLE "hr_attendance_entries" ADD CONSTRAINT "hr_attendance_entries_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hr_attendance_entries" ADD CONSTRAINT "hr_attendance_entries_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "hr_employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;
