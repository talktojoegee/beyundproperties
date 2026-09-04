-- CreateEnum
CREATE TYPE "ai_credit_transaction_type" AS ENUM ('purchase', 'deduction', 'refund', 'bonus', 'adjustment');

-- CreateTable
CREATE TABLE "ai_credit_balances" (
    "membership_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "balance" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "total_purchased" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "total_used" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "ai_credit_balances_pkey" PRIMARY KEY ("membership_id")
);

-- CreateTable
CREATE TABLE "ai_credit_transactions" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "membership_id" UUID,
    "type" "ai_credit_transaction_type" NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "balance_after" DECIMAL(15,2) NOT NULL,
    "description" VARCHAR(500) NOT NULL,
    "conversation_id" UUID,
    "pack_id" UUID,
    "payment_ref" VARCHAR(255),
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_credit_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_credit_packs" (
    "id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "description" VARCHAR(500),
    "credits" DECIMAL(15,2) NOT NULL,
    "price" DECIMAL(15,2) NOT NULL,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'NGN',
    "bonus_credits" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "badge" VARCHAR(50),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "ai_credit_packs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_credit_settings" (
    "id" VARCHAR(50) NOT NULL,
    "credits_per_prompt" DECIMAL(10,2) NOT NULL DEFAULT 1,
    "credits_per_tool_call" DECIMAL(10,2) NOT NULL DEFAULT 0.5,
    "free_monthly_credits" DECIMAL(15,2) NOT NULL DEFAULT 50,
    "low_balance_threshold" DECIMAL(15,2) NOT NULL DEFAULT 10,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "ai_credit_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_ai_credit_balances_tenant" ON "ai_credit_balances"("tenant_id");

-- CreateIndex
CREATE INDEX "idx_ai_credit_tx_tenant" ON "ai_credit_transactions"("tenant_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "idx_ai_credit_tx_type" ON "ai_credit_transactions"("tenant_id", "type");

-- AddForeignKey
ALTER TABLE "ai_credit_balances" ADD CONSTRAINT "ai_credit_balances_membership_id_fkey" FOREIGN KEY ("membership_id") REFERENCES "tenant_memberships"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_credit_balances" ADD CONSTRAINT "ai_credit_balances_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_credit_transactions" ADD CONSTRAINT "ai_credit_transactions_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
