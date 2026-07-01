ALTER TABLE "hr_employees"
  ADD COLUMN "base_salary" DECIMAL(12,2),
  ADD COLUMN "pay_frequency" VARCHAR(50),
  ADD COLUMN "salary_currency" VARCHAR(3) DEFAULT 'NGN';

CREATE TABLE "hr_leave_types" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "default_days" DECIMAL(5,1) NOT NULL DEFAULT 0,
    "is_paid" BOOLEAN NOT NULL DEFAULT true,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "hr_leave_types_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "uq_hr_leave_types_tenant_name" ON "hr_leave_types"("tenant_id", "name");
CREATE INDEX "idx_hr_leave_types_tenant" ON "hr_leave_types"("tenant_id");

ALTER TABLE "hr_leave_types" ADD CONSTRAINT "hr_leave_types_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
