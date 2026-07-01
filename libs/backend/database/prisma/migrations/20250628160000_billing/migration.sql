-- CreateEnum
CREATE TYPE "BillingProvider" AS ENUM ('stripe', 'paystack');

-- CreateEnum
CREATE TYPE "SubscriptionStatus" AS ENUM ('incomplete', 'trialing', 'active', 'past_due', 'grace', 'cancelled', 'unpaid');

-- CreateTable
CREATE TABLE "billing_customers" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "provider" "BillingProvider" NOT NULL,
    "external_customer_id" VARCHAR(255) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "billing_customers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "addon_subscriptions" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "tenant_addon_id" UUID NOT NULL,
    "billing_customer_id" UUID NOT NULL,
    "provider" "BillingProvider" NOT NULL,
    "external_subscription_id" VARCHAR(255),
    "external_reference" VARCHAR(255),
    "status" "SubscriptionStatus" NOT NULL DEFAULT 'incomplete',
    "current_period_end" TIMESTAMPTZ(6),
    "cancel_at_period_end" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "addon_subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_billing_customers_tenant" ON "billing_customers"("tenant_id");

-- CreateIndex
CREATE UNIQUE INDEX "billing_customers_tenant_id_provider_key" ON "billing_customers"("tenant_id", "provider");

-- CreateIndex
CREATE UNIQUE INDEX "billing_customers_provider_external_customer_id_key" ON "billing_customers"("provider", "external_customer_id");

-- CreateIndex
CREATE UNIQUE INDEX "addon_subscriptions_tenant_addon_id_key" ON "addon_subscriptions"("tenant_addon_id");

-- CreateIndex
CREATE INDEX "idx_addon_subscriptions_tenant" ON "addon_subscriptions"("tenant_id");

-- CreateIndex
CREATE INDEX "idx_addon_subscriptions_external" ON "addon_subscriptions"("external_subscription_id");

-- AddForeignKey
ALTER TABLE "billing_customers" ADD CONSTRAINT "billing_customers_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "addon_subscriptions" ADD CONSTRAINT "addon_subscriptions_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "addon_subscriptions" ADD CONSTRAINT "addon_subscriptions_tenant_addon_id_fkey" FOREIGN KEY ("tenant_addon_id") REFERENCES "tenant_addons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "addon_subscriptions" ADD CONSTRAINT "addon_subscriptions_billing_customer_id_fkey" FOREIGN KEY ("billing_customer_id") REFERENCES "billing_customers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
