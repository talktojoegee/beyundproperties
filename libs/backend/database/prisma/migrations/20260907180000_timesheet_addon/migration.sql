-- Rename Visitors → Timesheet (idempotent when seed already created timesheet).

-- If both rows exist, move tenant installs from visitors onto timesheet, then drop visitors.
UPDATE "tenant_addons" ta
SET "addon_id" = timesheet.id
FROM "addons" visitors
JOIN "addons" timesheet ON timesheet."slug" = 'timesheet'
WHERE visitors."slug" = 'visitors'
  AND ta."addon_id" = visitors.id
  AND NOT EXISTS (
    SELECT 1
    FROM "tenant_addons" existing
    WHERE existing."tenant_id" = ta."tenant_id"
      AND existing."addon_id" = timesheet.id
  );

DELETE FROM "tenant_addons" ta
USING "addons" visitors
WHERE visitors."slug" = 'visitors'
  AND ta."addon_id" = visitors.id;

DELETE FROM "addon_dependencies" ad
USING "addons" visitors
WHERE visitors."slug" = 'visitors'
  AND (ad."addon_id" = visitors.id OR ad."depends_on_id" = visitors.id);

DELETE FROM "addons"
WHERE "slug" = 'visitors';

-- If only visitors remains, rename it to timesheet.
UPDATE "addons"
SET
  "slug" = 'timesheet',
  "name" = 'Timesheet',
  "description" = 'Clock in/out, weekly timesheets, overtime, and manager approvals',
  "price" = 15,
  "updated_at" = NOW()
WHERE "slug" = 'visitors';

-- Ensure timesheet catalog metadata is correct when it already existed.
UPDATE "addons"
SET
  "name" = 'Timesheet',
  "description" = 'Clock in/out, weekly timesheets, overtime, and manager approvals',
  "price" = 15,
  "updated_at" = NOW()
WHERE "slug" = 'timesheet';

-- Ensure Timesheet depends on HR (same as Leave).
INSERT INTO "addon_dependencies" ("addon_id", "depends_on_id")
SELECT timesheet.id, hr.id
FROM "addons" timesheet
CROSS JOIN "addons" hr
WHERE timesheet."slug" = 'timesheet'
  AND hr."slug" = 'hr'
ON CONFLICT DO NOTHING;

CREATE TYPE "TimesheetPeriodStatus" AS ENUM ('open', 'submitted', 'approved', 'rejected', 'locked');

CREATE TABLE "timesheet_settings" (
  "tenant_id" UUID NOT NULL,
  "week_starts_on" INTEGER NOT NULL DEFAULT 1,
  "standard_daily_minutes" INTEGER NOT NULL DEFAULT 480,
  "overtime_daily_minutes" INTEGER NOT NULL DEFAULT 480,
  "overtime_weekly_minutes" INTEGER NOT NULL DEFAULT 2400,
  "overtime_multiplier" DECIMAL(4,2) NOT NULL DEFAULT 1.50,
  "require_manager_approval" BOOLEAN NOT NULL DEFAULT true,
  "allow_manual_entries" BOOLEAN NOT NULL DEFAULT true,
  "timezone" VARCHAR(64) NOT NULL DEFAULT 'Africa/Lagos',
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "timesheet_settings_pkey" PRIMARY KEY ("tenant_id")
);

CREATE TABLE "timesheet_periods" (
  "id" UUID NOT NULL,
  "tenant_id" UUID NOT NULL,
  "employee_id" UUID NOT NULL,
  "period_start" DATE NOT NULL,
  "period_end" DATE NOT NULL,
  "status" "TimesheetPeriodStatus" NOT NULL DEFAULT 'open',
  "submitted_at" TIMESTAMPTZ(6),
  "reviewed_at" TIMESTAMPTZ(6),
  "reviewed_by_membership_id" UUID,
  "review_note" VARCHAR(500),
  "employee_note" VARCHAR(500),
  "total_worked_minutes" INTEGER NOT NULL DEFAULT 0,
  "total_regular_minutes" INTEGER NOT NULL DEFAULT 0,
  "total_overtime_minutes" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "timesheet_periods_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "timesheet_manual_entries" (
  "id" UUID NOT NULL,
  "tenant_id" UUID NOT NULL,
  "employee_id" UUID NOT NULL,
  "period_id" UUID,
  "work_date" DATE NOT NULL,
  "start_at" TIMESTAMPTZ(6) NOT NULL,
  "end_at" TIMESTAMPTZ(6) NOT NULL,
  "break_minutes" INTEGER NOT NULL DEFAULT 0,
  "note" VARCHAR(500),
  "created_by_membership_id" UUID NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "timesheet_manual_entries_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "uq_timesheet_periods_tenant_employee_start"
  ON "timesheet_periods"("tenant_id", "employee_id", "period_start");
CREATE INDEX "idx_timesheet_periods_tenant_status"
  ON "timesheet_periods"("tenant_id", "status");
CREATE INDEX "idx_timesheet_periods_employee_status"
  ON "timesheet_periods"("tenant_id", "employee_id", "status");
CREATE INDEX "idx_timesheet_manual_entries_employee_date"
  ON "timesheet_manual_entries"("tenant_id", "employee_id", "work_date");
CREATE INDEX "idx_timesheet_manual_entries_period"
  ON "timesheet_manual_entries"("period_id");

ALTER TABLE "timesheet_settings"
  ADD CONSTRAINT "timesheet_settings_tenant_id_fkey"
  FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "timesheet_periods"
  ADD CONSTRAINT "timesheet_periods_tenant_id_fkey"
  FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "timesheet_periods"
  ADD CONSTRAINT "timesheet_periods_employee_id_fkey"
  FOREIGN KEY ("employee_id") REFERENCES "hr_employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "timesheet_periods"
  ADD CONSTRAINT "timesheet_periods_reviewed_by_membership_id_fkey"
  FOREIGN KEY ("reviewed_by_membership_id") REFERENCES "tenant_memberships"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "timesheet_manual_entries"
  ADD CONSTRAINT "timesheet_manual_entries_tenant_id_fkey"
  FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "timesheet_manual_entries"
  ADD CONSTRAINT "timesheet_manual_entries_employee_id_fkey"
  FOREIGN KEY ("employee_id") REFERENCES "hr_employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "timesheet_manual_entries"
  ADD CONSTRAINT "timesheet_manual_entries_period_id_fkey"
  FOREIGN KEY ("period_id") REFERENCES "timesheet_periods"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "timesheet_manual_entries"
  ADD CONSTRAINT "timesheet_manual_entries_created_by_membership_id_fkey"
  FOREIGN KEY ("created_by_membership_id") REFERENCES "tenant_memberships"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
