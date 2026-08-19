-- AlterEnum
ALTER TYPE "AccountingJournalSourceType" ADD VALUE 'project_expense';
ALTER TYPE "AccountingJournalSourceType" ADD VALUE 'project_income';

-- CreateEnum
CREATE TYPE "ProjectExpensePaymentMethod" AS ENUM ('accrual', 'cash');
CREATE TYPE "ProjectExpenseStatus" AS ENUM ('draft', 'approved', 'void');
CREATE TYPE "ProjectIncomeStatus" AS ENUM ('draft', 'received', 'void');

-- CreateTable
CREATE TABLE "project_expenses" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "project_id" UUID NOT NULL,
    "reference" VARCHAR(50) NOT NULL,
    "description" VARCHAR(500) NOT NULL,
    "vendor_name" VARCHAR(255),
    "amount" DECIMAL(15,2) NOT NULL,
    "expense_date" DATE NOT NULL,
    "payment_method" "ProjectExpensePaymentMethod" NOT NULL DEFAULT 'accrual',
    "status" "ProjectExpenseStatus" NOT NULL DEFAULT 'draft',
    "expense_account_id" UUID,
    "notes" TEXT,
    "created_by_membership_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "project_expenses_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "project_incomes" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "project_id" UUID NOT NULL,
    "reference" VARCHAR(50) NOT NULL,
    "description" VARCHAR(500) NOT NULL,
    "payer_name" VARCHAR(255),
    "amount" DECIMAL(15,2) NOT NULL,
    "income_date" DATE NOT NULL,
    "status" "ProjectIncomeStatus" NOT NULL DEFAULT 'draft',
    "revenue_account_id" UUID,
    "notes" TEXT,
    "created_by_membership_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "project_incomes_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "uq_project_expenses_tenant_reference" ON "project_expenses"("tenant_id", "reference");
CREATE INDEX "idx_project_expenses_tenant" ON "project_expenses"("tenant_id");
CREATE INDEX "idx_project_expenses_project" ON "project_expenses"("project_id");
CREATE INDEX "idx_project_expenses_tenant_status" ON "project_expenses"("tenant_id", "status");

CREATE UNIQUE INDEX "uq_project_incomes_tenant_reference" ON "project_incomes"("tenant_id", "reference");
CREATE INDEX "idx_project_incomes_tenant" ON "project_incomes"("tenant_id");
CREATE INDEX "idx_project_incomes_project" ON "project_incomes"("project_id");
CREATE INDEX "idx_project_incomes_tenant_status" ON "project_incomes"("tenant_id", "status");

ALTER TABLE "project_expenses" ADD CONSTRAINT "project_expenses_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "project_expenses" ADD CONSTRAINT "project_expenses_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "project_expenses" ADD CONSTRAINT "project_expenses_expense_account_id_fkey" FOREIGN KEY ("expense_account_id") REFERENCES "accounting_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "project_expenses" ADD CONSTRAINT "project_expenses_created_by_membership_id_fkey" FOREIGN KEY ("created_by_membership_id") REFERENCES "tenant_memberships"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "project_incomes" ADD CONSTRAINT "project_incomes_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "project_incomes" ADD CONSTRAINT "project_incomes_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "project_incomes" ADD CONSTRAINT "project_incomes_revenue_account_id_fkey" FOREIGN KEY ("revenue_account_id") REFERENCES "accounting_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "project_incomes" ADD CONSTRAINT "project_incomes_created_by_membership_id_fkey" FOREIGN KEY ("created_by_membership_id") REFERENCES "tenant_memberships"("id") ON DELETE SET NULL ON UPDATE CASCADE;
