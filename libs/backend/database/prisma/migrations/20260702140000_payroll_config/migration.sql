-- Payroll configuration: settings extensions, tax bands, reliefs, deductions, salary structures

ALTER TABLE "payroll_settings"
  ADD COLUMN IF NOT EXISTS "tax_method" VARCHAR(50) NOT NULL DEFAULT 'progressive',
  ADD COLUMN IF NOT EXISTS "pay_frequency" VARCHAR(50) NOT NULL DEFAULT 'monthly',
  ADD COLUMN IF NOT EXISTS "pension_calc_base" VARCHAR(50) NOT NULL DEFAULT 'basic_transport_housing',
  ADD COLUMN IF NOT EXISTS "enable_pension" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "enable_nhf" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "enable_nhis" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "gl_salary_expense" VARCHAR(100),
  ADD COLUMN IF NOT EXISTS "gl_salary_payable" VARCHAR(100),
  ADD COLUMN IF NOT EXISTS "gl_paye_payable" VARCHAR(100),
  ADD COLUMN IF NOT EXISTS "gl_pension_payable" VARCHAR(100),
  ADD COLUMN IF NOT EXISTS "gl_nhf_payable" VARCHAR(100),
  ADD COLUMN IF NOT EXISTS "gl_nhis_payable" VARCHAR(100);

ALTER TABLE "payroll_runs"
  ADD COLUMN IF NOT EXISTS "description" VARCHAR(255),
  ADD COLUMN IF NOT EXISTS "notes" TEXT,
  ADD COLUMN IF NOT EXISTS "posted_to_gl" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS "payroll_tax_bands" (
  "id" UUID NOT NULL,
  "tenant_id" UUID NOT NULL,
  "min_annual" DECIMAL(14,2) NOT NULL,
  "max_annual" DECIMAL(14,2),
  "rate" DECIMAL(5,4) NOT NULL,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "description" VARCHAR(255),
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payroll_tax_bands_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "idx_payroll_tax_bands_tenant" ON "payroll_tax_bands"("tenant_id", "sort_order");

ALTER TABLE "payroll_tax_bands"
  ADD CONSTRAINT "payroll_tax_bands_tenant_id_fkey"
  FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "payroll_tax_reliefs" (
  "id" UUID NOT NULL,
  "tenant_id" UUID NOT NULL,
  "name" VARCHAR(150) NOT NULL,
  "code" VARCHAR(50) NOT NULL,
  "relief_type" VARCHAR(50) NOT NULL,
  "value" DECIMAL(12,4) NOT NULL,
  "annual_cap" DECIMAL(14,2),
  "description" TEXT,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payroll_tax_reliefs_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "uq_payroll_tax_reliefs_tenant_code" ON "payroll_tax_reliefs"("tenant_id", "code");
CREATE INDEX IF NOT EXISTS "idx_payroll_tax_reliefs_tenant" ON "payroll_tax_reliefs"("tenant_id", "sort_order");

ALTER TABLE "payroll_tax_reliefs"
  ADD CONSTRAINT "payroll_tax_reliefs_tenant_id_fkey"
  FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "payroll_statutory_deductions" (
  "id" UUID NOT NULL,
  "tenant_id" UUID NOT NULL,
  "name" VARCHAR(150) NOT NULL,
  "code" VARCHAR(50) NOT NULL,
  "employee_rate" DECIMAL(7,4) NOT NULL DEFAULT 0,
  "employer_rate" DECIMAL(7,4) NOT NULL DEFAULT 0,
  "calc_base" VARCHAR(50) NOT NULL DEFAULT 'basic',
  "monthly_cap" DECIMAL(12,2),
  "description" TEXT,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payroll_statutory_deductions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "uq_payroll_statutory_deductions_tenant_code" ON "payroll_statutory_deductions"("tenant_id", "code");
CREATE INDEX IF NOT EXISTS "idx_payroll_statutory_deductions_tenant" ON "payroll_statutory_deductions"("tenant_id");

ALTER TABLE "payroll_statutory_deductions"
  ADD CONSTRAINT "payroll_statutory_deductions_tenant_id_fkey"
  FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "payroll_salary_structures" (
  "id" UUID NOT NULL,
  "tenant_id" UUID NOT NULL,
  "employee_id" UUID NOT NULL,
  "effective_date" DATE NOT NULL,
  "basic_salary" DECIMAL(12,2) NOT NULL,
  "notes" TEXT,
  "status" VARCHAR(30) NOT NULL DEFAULT 'active',
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payroll_salary_structures_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "idx_payroll_salary_structures_tenant_employee" ON "payroll_salary_structures"("tenant_id", "employee_id");

ALTER TABLE "payroll_salary_structures"
  ADD CONSTRAINT "payroll_salary_structures_tenant_id_fkey"
  FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "payroll_salary_structures"
  ADD CONSTRAINT "payroll_salary_structures_employee_id_fkey"
  FOREIGN KEY ("employee_id") REFERENCES "hr_employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "payroll_salary_structure_components" (
  "id" UUID NOT NULL,
  "structure_id" UUID NOT NULL,
  "name" VARCHAR(100) NOT NULL,
  "component_type" VARCHAR(30) NOT NULL,
  "calc_method" VARCHAR(30) NOT NULL,
  "value" DECIMAL(12,4) NOT NULL,
  "taxable" BOOLEAN NOT NULL DEFAULT true,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payroll_salary_structure_components_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "idx_payroll_salary_components_structure" ON "payroll_salary_structure_components"("structure_id", "sort_order");

ALTER TABLE "payroll_salary_structure_components"
  ADD CONSTRAINT "payroll_salary_structure_components_structure_id_fkey"
  FOREIGN KEY ("structure_id") REFERENCES "payroll_salary_structures"("id") ON DELETE CASCADE ON UPDATE CASCADE;
