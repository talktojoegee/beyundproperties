-- CreateEnum
CREATE TYPE "AccountingAccountType" AS ENUM ('asset', 'liability', 'equity', 'revenue', 'expense');

-- CreateEnum
CREATE TYPE "AccountingJournalEntryStatus" AS ENUM ('draft', 'posted', 'voided');

-- CreateEnum
CREATE TYPE "AccountingJournalSourceType" AS ENUM ('crm_invoice', 'crm_payment');

-- CreateTable
CREATE TABLE "accounting_accounts" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "code" VARCHAR(20) NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "type" "AccountingAccountType" NOT NULL,
    "description" TEXT,
    "is_system" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "accounting_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "accounting_journal_entries" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "entry_number" VARCHAR(50) NOT NULL,
    "entry_date" DATE NOT NULL,
    "description" VARCHAR(500) NOT NULL,
    "source_type" "AccountingJournalSourceType",
    "source_id" UUID,
    "status" "AccountingJournalEntryStatus" NOT NULL DEFAULT 'posted',
    "posted_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "accounting_journal_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "accounting_journal_entry_lines" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "entry_id" UUID NOT NULL,
    "account_id" UUID NOT NULL,
    "description" VARCHAR(500),
    "debit" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "credit" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "accounting_journal_entry_lines_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_accounting_accounts_tenant" ON "accounting_accounts"("tenant_id");

-- CreateIndex
CREATE UNIQUE INDEX "accounting_accounts_tenant_id_code_key" ON "accounting_accounts"("tenant_id", "code");

-- CreateIndex
CREATE INDEX "idx_accounting_journal_entries_tenant" ON "accounting_journal_entries"("tenant_id");

-- CreateIndex
CREATE UNIQUE INDEX "accounting_journal_entries_tenant_id_source_type_source_id_key" ON "accounting_journal_entries"("tenant_id", "source_type", "source_id");

-- CreateIndex
CREATE INDEX "idx_accounting_journal_entry_lines_tenant" ON "accounting_journal_entry_lines"("tenant_id");

-- CreateIndex
CREATE INDEX "idx_accounting_journal_entry_lines_entry" ON "accounting_journal_entry_lines"("entry_id");

-- CreateIndex
CREATE INDEX "idx_accounting_journal_entry_lines_account" ON "accounting_journal_entry_lines"("account_id");

-- AddForeignKey
ALTER TABLE "accounting_accounts" ADD CONSTRAINT "accounting_accounts_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "accounting_journal_entries" ADD CONSTRAINT "accounting_journal_entries_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "accounting_journal_entry_lines" ADD CONSTRAINT "accounting_journal_entry_lines_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "accounting_journal_entry_lines" ADD CONSTRAINT "accounting_journal_entry_lines_entry_id_fkey" FOREIGN KEY ("entry_id") REFERENCES "accounting_journal_entries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "accounting_journal_entry_lines" ADD CONSTRAINT "accounting_journal_entry_lines_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounting_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
