-- AlterEnum
ALTER TYPE "AccountingJournalSourceType" ADD VALUE 'manual';

-- CreateEnum
CREATE TYPE "AccountingBankTransactionType" AS ENUM ('deposit', 'withdrawal');

-- CreateEnum
CREATE TYPE "AccountingBankTransactionStatus" AS ENUM ('unmatched', 'matched', 'excluded');

-- AlterTable
ALTER TABLE "accounting_journal_entries" ADD COLUMN "created_by_membership_id" UUID,
ADD COLUMN "voided_at" TIMESTAMPTZ(6),
ADD COLUMN "void_reason" VARCHAR(500);

-- AlterTable: posted_at nullable for drafts
ALTER TABLE "accounting_journal_entries" ALTER COLUMN "posted_at" DROP NOT NULL;

-- AlterTable
ALTER TABLE "accounting_journal_entry_lines" ADD COLUMN "reconciled_at" TIMESTAMPTZ(6);

-- CreateTable
CREATE TABLE "accounting_bank_accounts" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "gl_account_id" UUID NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "account_number" VARCHAR(50),
    "currency" VARCHAR(3) NOT NULL DEFAULT 'NGN',
    "opening_balance" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "accounting_bank_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "accounting_bank_transactions" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "bank_account_id" UUID NOT NULL,
    "transaction_date" DATE NOT NULL,
    "description" VARCHAR(500) NOT NULL,
    "reference" VARCHAR(100),
    "type" "AccountingBankTransactionType" NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "status" "AccountingBankTransactionStatus" NOT NULL DEFAULT 'unmatched',
    "matched_entry_line_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "accounting_bank_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_accounting_bank_accounts_tenant" ON "accounting_bank_accounts"("tenant_id");

-- CreateIndex
CREATE INDEX "idx_accounting_bank_transactions_tenant" ON "accounting_bank_transactions"("tenant_id");

-- CreateIndex
CREATE INDEX "idx_accounting_bank_transactions_bank_account" ON "accounting_bank_transactions"("bank_account_id");

-- AddForeignKey
ALTER TABLE "accounting_journal_entries" ADD CONSTRAINT "accounting_journal_entries_created_by_membership_id_fkey" FOREIGN KEY ("created_by_membership_id") REFERENCES "tenant_memberships"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "accounting_bank_accounts" ADD CONSTRAINT "accounting_bank_accounts_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "accounting_bank_accounts" ADD CONSTRAINT "accounting_bank_accounts_gl_account_id_fkey" FOREIGN KEY ("gl_account_id") REFERENCES "accounting_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "accounting_bank_transactions" ADD CONSTRAINT "accounting_bank_transactions_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "accounting_bank_transactions" ADD CONSTRAINT "accounting_bank_transactions_bank_account_id_fkey" FOREIGN KEY ("bank_account_id") REFERENCES "accounting_bank_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "accounting_bank_transactions" ADD CONSTRAINT "accounting_bank_transactions_matched_entry_line_id_fkey" FOREIGN KEY ("matched_entry_line_id") REFERENCES "accounting_journal_entry_lines"("id") ON DELETE SET NULL ON UPDATE CASCADE;
