-- AlterTable
ALTER TABLE "hr_attendance_entries" ADD COLUMN "clock_in_ip" VARCHAR(45),
ADD COLUMN "clock_out_ip" VARCHAR(45);

-- CreateTable
CREATE TABLE "hr_attendance_settings" (
    "tenant_id" UUID NOT NULL,
    "work_day_start" VARCHAR(5) NOT NULL DEFAULT '09:00',
    "work_day_end" VARCHAR(5) NOT NULL DEFAULT '17:00',
    "timezone" VARCHAR(64) NOT NULL DEFAULT 'Africa/Lagos',
    "allow_remote_attendance" BOOLEAN NOT NULL DEFAULT true,
    "allowed_ip_addresses" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "enforce_work_hours" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "hr_attendance_settings_pkey" PRIMARY KEY ("tenant_id")
);

-- AddForeignKey
ALTER TABLE "hr_attendance_settings" ADD CONSTRAINT "hr_attendance_settings_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
