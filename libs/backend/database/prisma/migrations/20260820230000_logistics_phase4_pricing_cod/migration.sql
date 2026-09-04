-- Phase 4: pricing rules, COD ledger, rider commissions

CREATE TYPE "LogisticsCommissionType" AS ENUM ('fixed', 'percent_of_fee');
CREATE TYPE "LogisticsCodPaymentMethod" AS ENUM ('cash', 'pos', 'bank_transfer', 'online');
CREATE TYPE "LogisticsCodTxnType" AS ENUM ('collection', 'remittance', 'settlement', 'adjustment');
CREATE TYPE "LogisticsCodTxnStatus" AS ENUM ('pending', 'completed', 'disputed');
CREATE TYPE "LogisticsCommissionStatus" AS ENUM ('pending', 'approved', 'paid', 'void');

ALTER TABLE "logistics_settings"
  ADD COLUMN "default_base_fee" DECIMAL(15,2) NOT NULL DEFAULT 1500,
  ADD COLUMN "price_per_kg" DECIMAL(15,2) NOT NULL DEFAULT 100,
  ADD COLUMN "price_per_km" DECIMAL(15,2) NOT NULL DEFAULT 50,
  ADD COLUMN "express_surcharge" DECIMAL(15,2) NOT NULL DEFAULT 500,
  ADD COLUMN "same_day_surcharge" DECIMAL(15,2) NOT NULL DEFAULT 1500,
  ADD COLUMN "insurance_rate_percent" DECIMAL(8,4) NOT NULL DEFAULT 1,
  ADD COLUMN "default_commission_type" "LogisticsCommissionType" NOT NULL DEFAULT 'fixed',
  ADD COLUMN "default_commission_value" DECIMAL(15,2) NOT NULL DEFAULT 500;

ALTER TABLE "logistics_shipments"
  ADD COLUMN "cod_collected_amount" DECIMAL(15,2) NOT NULL DEFAULT 0,
  ADD COLUMN "cod_collected_at" TIMESTAMPTZ(6),
  ADD COLUMN "cod_collected_by_rider_id" UUID,
  ADD COLUMN "cod_payment_method" "LogisticsCodPaymentMethod",
  ADD COLUMN "cod_settled_at" TIMESTAMPTZ(6);

ALTER TABLE "logistics_shipments"
  ADD CONSTRAINT "logistics_shipments_cod_collected_by_rider_id_fkey"
  FOREIGN KEY ("cod_collected_by_rider_id") REFERENCES "logistics_riders"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "logistics_pricing_rules" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "origin_zone_id" UUID,
    "destination_zone_id" UUID,
    "package_type" "LogisticsPackageType",
    "priority" "LogisticsPriority",
    "min_weight_kg" DECIMAL(12,3),
    "max_weight_kg" DECIMAL(12,3),
    "base_price" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "price_per_kg" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "price_per_km" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "express_surcharge" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "same_day_surcharge" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "sort_order" INTEGER NOT NULL DEFAULT 100,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "logistics_pricing_rules_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "logistics_cod_transactions" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "shipment_id" UUID NOT NULL,
    "rider_id" UUID,
    "type" "LogisticsCodTxnType" NOT NULL,
    "status" "LogisticsCodTxnStatus" NOT NULL DEFAULT 'completed',
    "amount" DECIMAL(15,2) NOT NULL,
    "payment_method" "LogisticsCodPaymentMethod",
    "notes" TEXT,
    "created_by_membership_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "logistics_cod_transactions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "logistics_rider_commissions" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "rider_id" UUID NOT NULL,
    "shipment_id" UUID NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "commission_type" "LogisticsCommissionType" NOT NULL,
    "rate_or_value" DECIMAL(15,4) NOT NULL,
    "status" "LogisticsCommissionStatus" NOT NULL DEFAULT 'pending',
    "notes" TEXT,
    "earned_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "paid_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "logistics_rider_commissions_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "logistics_pricing_rules"
  ADD CONSTRAINT "logistics_pricing_rules_tenant_id_fkey"
  FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "logistics_pricing_rules"
  ADD CONSTRAINT "logistics_pricing_rules_origin_zone_id_fkey"
  FOREIGN KEY ("origin_zone_id") REFERENCES "logistics_zones"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "logistics_pricing_rules"
  ADD CONSTRAINT "logistics_pricing_rules_destination_zone_id_fkey"
  FOREIGN KEY ("destination_zone_id") REFERENCES "logistics_zones"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "logistics_cod_transactions"
  ADD CONSTRAINT "logistics_cod_transactions_tenant_id_fkey"
  FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "logistics_cod_transactions"
  ADD CONSTRAINT "logistics_cod_transactions_shipment_id_fkey"
  FOREIGN KEY ("shipment_id") REFERENCES "logistics_shipments"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "logistics_cod_transactions"
  ADD CONSTRAINT "logistics_cod_transactions_rider_id_fkey"
  FOREIGN KEY ("rider_id") REFERENCES "logistics_riders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "logistics_rider_commissions"
  ADD CONSTRAINT "logistics_rider_commissions_tenant_id_fkey"
  FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "logistics_rider_commissions"
  ADD CONSTRAINT "logistics_rider_commissions_rider_id_fkey"
  FOREIGN KEY ("rider_id") REFERENCES "logistics_riders"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "logistics_rider_commissions"
  ADD CONSTRAINT "logistics_rider_commissions_shipment_id_fkey"
  FOREIGN KEY ("shipment_id") REFERENCES "logistics_shipments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE INDEX "idx_logistics_pricing_rules_active" ON "logistics_pricing_rules"("tenant_id", "is_active", "sort_order");
CREATE INDEX "idx_logistics_cod_txns_tenant_type" ON "logistics_cod_transactions"("tenant_id", "type", "created_at" DESC);
CREATE INDEX "idx_logistics_cod_txns_shipment" ON "logistics_cod_transactions"("tenant_id", "shipment_id");
CREATE INDEX "idx_logistics_cod_txns_rider" ON "logistics_cod_transactions"("tenant_id", "rider_id");
CREATE UNIQUE INDEX "uq_logistics_commission_shipment" ON "logistics_rider_commissions"("shipment_id");
CREATE INDEX "idx_logistics_commissions_rider_status" ON "logistics_rider_commissions"("tenant_id", "rider_id", "status");
CREATE INDEX "idx_logistics_commissions_earned" ON "logistics_rider_commissions"("tenant_id", "earned_at" DESC);
