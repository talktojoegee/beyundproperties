-- Payroll module: settings, pay runs, Nigeria tax fields, payslip breakdown

ALTER TABLE "hr_employees"
  ADD COLUMN IF NOT EXISTS "housing_allowance" DECIMAL(12,2),
  ADD COLUMN IF NOT EXISTS "transport_allowance" DECIMAL(12,2),
  ADD COLUMN IF NOT EXISTS "annual_rent_paid" DECIMAL(12,2),
  ADD COLUMN IF NOT EXISTS "nhf_enabled" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "nhis_enabled" BOOLEAN NOT NULL DEFAULT false;

DO $$ BEGIN
  CREATE TYPE "PayrollRunStatus" AS ENUM ('draft', 'processed', 'approved', 'paid', 'cancelled');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS "payroll_settings" (
  "id" UUID NOT NULL,
  "tenant_id" UUID NOT NULL,
  "tax_regime" VARCHAR(50) NOT NULL DEFAULT 'nta_2026',
  "minimum_wage_monthly" DECIMAL(12,2) NOT NULL DEFAULT 70000,
  "pension_employee_rate" DECIMAL(5,4) NOT NULL DEFAULT 0.08,
  "pension_employer_rate" DECIMAL(5,4) NOT NULL DEFAULT 0.10,
  "nhf_rate" DECIMAL(5,4) NOT NULL DEFAULT 0.025,
  "nhis_employee_rate" DECIMAL(5,4) NOT NULL DEFAULT 0.05,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payroll_settings_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "payroll_settings_tenant_id_key" ON "payroll_settings"("tenant_id");

ALTER TABLE "payroll_settings"
  ADD CONSTRAINT "payroll_settings_tenant_id_fkey"
  FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "payroll_runs" (
  "id" UUID NOT NULL,
  "tenant_id" UUID NOT NULL,
  "period_start" DATE NOT NULL,
  "period_end" DATE NOT NULL,
  "pay_date" DATE NOT NULL,
  "status" "PayrollRunStatus" NOT NULL DEFAULT 'draft',
  "label" VARCHAR(255),
  "employee_count" INTEGER NOT NULL DEFAULT 0,
  "total_gross" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "total_net" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "total_paye" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "created_by_user_id" UUID,
  "approved_by_user_id" UUID,
  "approved_at" TIMESTAMPTZ(6),
  "paid_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payroll_runs_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "idx_payroll_runs_tenant_pay_date" ON "payroll_runs"("tenant_id", "pay_date");

ALTER TABLE "payroll_runs"
  ADD CONSTRAINT "payroll_runs_tenant_id_fkey"
  FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "payroll_runs"
  ADD CONSTRAINT "payroll_runs_created_by_user_id_fkey"
  FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "payroll_runs"
  ADD CONSTRAINT "payroll_runs_approved_by_user_id_fkey"
  FOREIGN KEY ("approved_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "hr_payslips"
  ADD COLUMN IF NOT EXISTS "payroll_run_id" UUID,
  ADD COLUMN IF NOT EXISTS "paye_amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "pension_employee" DECIMAL(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "pension_employer" DECIMAL(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "nhf_amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "nhis_amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "rent_relief" DECIMAL(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "taxable_income" DECIMAL(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "breakdown" JSONB NOT NULL DEFAULT '{}';

CREATE INDEX IF NOT EXISTS "idx_hr_payslips_run" ON "hr_payslips"("tenant_id", "payroll_run_id");

ALTER TABLE "hr_payslips"
  ADD CONSTRAINT "hr_payslips_payroll_run_id_fkey"
  FOREIGN KEY ("payroll_run_id") REFERENCES "payroll_runs"("id") ON DELETE SET NULL ON UPDATE CASCADE;
