-- Bulk SMS: replace integer credit scaffold with NGN wallet + messaging tables

CREATE TYPE "sms_sender_id_status" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
CREATE TYPE "bulk_sms_status" AS ENUM ('SENT', 'FAILED');
CREATE TYPE "bulk_sms_recurrence" AS ENUM ('ONCE', 'WEEKLY');
CREATE TYPE "bulk_sms_schedule_status" AS ENUM ('ACTIVE', 'COMPLETED', 'CANCELLED', 'FAILED');
CREATE TYPE "sms_wallet_tx_type" AS ENUM ('CREDIT', 'DEBIT');

CREATE TABLE "sms_wallets" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "balance" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "sms_wallets_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "sms_wallets_tenant_id_key" ON "sms_wallets"("tenant_id");

CREATE TABLE "sms_wallet_transactions" (
    "id" UUID NOT NULL,
    "wallet_id" UUID NOT NULL,
    "type" "sms_wallet_tx_type" NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "description" TEXT NOT NULL,
    "reference" VARCHAR(255),
    "provider" VARCHAR(64),
    "external_ref" VARCHAR(255),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sms_wallet_transactions_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "idx_sms_wallet_tx_wallet" ON "sms_wallet_transactions"("wallet_id");
CREATE INDEX "idx_sms_wallet_tx_external_ref" ON "sms_wallet_transactions"("external_ref");

CREATE TABLE "sms_phone_groups" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "phone_numbers" TEXT NOT NULL,
    "created_by_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "sms_phone_groups_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "idx_sms_phone_groups_tenant" ON "sms_phone_groups"("tenant_id");

CREATE TABLE "sms_sender_ids" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "sender_id" VARCHAR(11) NOT NULL,
    "purpose" TEXT NOT NULL,
    "status" "sms_sender_id_status" NOT NULL DEFAULT 'PENDING',
    "created_by_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "sms_sender_ids_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "idx_sms_sender_ids_tenant" ON "sms_sender_ids"("tenant_id");

CREATE TABLE "bulk_sms_schedules" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "sender_id" VARCHAR(32) NOT NULL,
    "phone_group_ids" JSONB,
    "phone_numbers" TEXT,
    "message" TEXT NOT NULL,
    "recurrence" "bulk_sms_recurrence" NOT NULL DEFAULT 'ONCE',
    "recurrence_days" JSONB,
    "scheduled_at" TIMESTAMPTZ(6) NOT NULL,
    "next_run_at" TIMESTAMPTZ(6) NOT NULL,
    "last_run_at" TIMESTAMPTZ(6),
    "last_run_error" TEXT,
    "status" "bulk_sms_schedule_status" NOT NULL DEFAULT 'ACTIVE',
    "created_by_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "bulk_sms_schedules_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "idx_bulk_sms_schedules_tenant" ON "bulk_sms_schedules"("tenant_id");
CREATE INDEX "idx_bulk_sms_schedules_status" ON "bulk_sms_schedules"("status");
CREATE INDEX "idx_bulk_sms_schedules_next_run" ON "bulk_sms_schedules"("next_run_at");

CREATE TABLE "bulk_sms_messages" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "schedule_id" UUID,
    "sender_id_label" VARCHAR(32) NOT NULL,
    "phone_numbers" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "pages" INTEGER NOT NULL,
    "recipient_count" INTEGER NOT NULL,
    "cost" DECIMAL(12,2) NOT NULL,
    "status" "bulk_sms_status" NOT NULL,
    "gateway" VARCHAR(64),
    "response_data" JSONB,
    "sent_by_id" UUID,
    "sent_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bulk_sms_messages_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "idx_bulk_sms_messages_tenant" ON "bulk_sms_messages"("tenant_id");
CREATE INDEX "idx_bulk_sms_messages_status" ON "bulk_sms_messages"("status");
CREATE INDEX "idx_bulk_sms_messages_schedule" ON "bulk_sms_messages"("schedule_id");

-- Migrate any scaffold wallets (integer credits → ₦0 NGN wallets)
INSERT INTO "sms_wallets" ("id", "tenant_id", "balance", "created_at", "updated_at")
SELECT gen_random_uuid(), "tenant_id", 0, "created_at", "updated_at"
FROM "sms_credit_balances"
ON CONFLICT ("tenant_id") DO NOTHING;

DROP TABLE IF EXISTS "sms_credit_balances";

ALTER TABLE "sms_wallets" ADD CONSTRAINT "sms_wallets_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "sms_wallet_transactions" ADD CONSTRAINT "sms_wallet_transactions_wallet_id_fkey" FOREIGN KEY ("wallet_id") REFERENCES "sms_wallets"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "sms_phone_groups" ADD CONSTRAINT "sms_phone_groups_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "sms_sender_ids" ADD CONSTRAINT "sms_sender_ids_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "bulk_sms_schedules" ADD CONSTRAINT "bulk_sms_schedules_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "bulk_sms_messages" ADD CONSTRAINT "bulk_sms_messages_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "bulk_sms_messages" ADD CONSTRAINT "bulk_sms_messages_schedule_id_fkey" FOREIGN KEY ("schedule_id") REFERENCES "bulk_sms_schedules"("id") ON DELETE SET NULL ON UPDATE CASCADE;
