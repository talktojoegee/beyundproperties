-- AlterEnum LeaseStatus
ALTER TYPE "LeaseStatus" ADD VALUE IF NOT EXISTS 'cancelled';

-- AlterEnum AccountingJournalSourceType
ALTER TYPE "AccountingJournalSourceType" ADD VALUE IF NOT EXISTS 'lease_payment';

-- CreateEnum LeasePaymentType
DO $$ BEGIN
  CREATE TYPE "LeasePaymentType" AS ENUM ('rent', 'deposit', 'balance');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- CreateEnum LeasePaymentMethod
DO $$ BEGIN
  CREATE TYPE "LeasePaymentMethod" AS ENUM ('cash', 'bank_transfer', 'card', 'cheque', 'other');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS "lease_payments" (
  "id" UUID NOT NULL,
  "tenant_id" UUID NOT NULL,
  "lease_id" UUID NOT NULL,
  "type" "LeasePaymentType" NOT NULL,
  "amount" DECIMAL(12,2) NOT NULL,
  "method" "LeasePaymentMethod" NOT NULL DEFAULT 'bank_transfer',
  "reference" VARCHAR(100),
  "notes" TEXT,
  "paid_at" TIMESTAMPTZ(6) NOT NULL,
  "posted_to_gl" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  "deleted_at" TIMESTAMPTZ(6),
  CONSTRAINT "lease_payments_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "idx_lease_payments_tenant" ON "lease_payments"("tenant_id");
CREATE INDEX IF NOT EXISTS "idx_lease_payments_lease" ON "lease_payments"("lease_id");
CREATE INDEX IF NOT EXISTS "idx_lease_payments_paid_at" ON "lease_payments"("paid_at");

ALTER TABLE "lease_payments"
  DROP CONSTRAINT IF EXISTS "lease_payments_lease_id_fkey";
ALTER TABLE "lease_payments"
  ADD CONSTRAINT "lease_payments_lease_id_fkey"
  FOREIGN KEY ("lease_id") REFERENCES "leases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "lease_payments"
  DROP CONSTRAINT IF EXISTS "lease_payments_tenant_id_fkey";
ALTER TABLE "lease_payments"
  ADD CONSTRAINT "lease_payments_tenant_id_fkey"
  FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "tenancy_settings" (
  "id" UUID NOT NULL,
  "tenant_id" UUID NOT NULL,
  "renewal_reminder_days" INTEGER NOT NULL DEFAULT 90,
  "rent_due_reminder_days" INTEGER NOT NULL DEFAULT 14,
  "notice_period_days" INTEGER NOT NULL DEFAULT 30,
  "default_lease_term_months" INTEGER NOT NULL DEFAULT 12,
  "post_payments_to_ledger" BOOLEAN NOT NULL DEFAULT false,
  "email_renewal_subject" VARCHAR(255),
  "email_renewal_body" TEXT,
  "email_rent_due_subject" VARCHAR(255),
  "email_rent_due_body" TEXT,
  "email_welcome_subject" VARCHAR(255),
  "email_welcome_body" TEXT,
  "sms_renewal_template" TEXT,
  "sms_rent_due_template" TEXT,
  "sms_welcome_template" TEXT,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "tenancy_settings_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "tenancy_settings_tenant_id_key" ON "tenancy_settings"("tenant_id");

ALTER TABLE "tenancy_settings"
  DROP CONSTRAINT IF EXISTS "tenancy_settings_tenant_id_fkey";
ALTER TABLE "tenancy_settings"
  ADD CONSTRAINT "tenancy_settings_tenant_id_fkey"
  FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
