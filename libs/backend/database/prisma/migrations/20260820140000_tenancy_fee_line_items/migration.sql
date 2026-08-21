-- Tenancy fee catalog + lease fee line items; amount paid now remains leases.deposit_amount.

ALTER TYPE "LeasePaymentType" ADD VALUE IF NOT EXISTS 'fee';

CREATE TABLE IF NOT EXISTS "tenancy_fee_type_options" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "slug" VARCHAR(50) NOT NULL,
    "label" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_system" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_refundable" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "tenancy_fee_type_options_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "uq_tenancy_fee_type_options_tenant_slug"
  ON "tenancy_fee_type_options"("tenant_id", "slug");
CREATE INDEX IF NOT EXISTS "idx_tenancy_fee_type_options_tenant"
  ON "tenancy_fee_type_options"("tenant_id");

ALTER TABLE "tenancy_fee_type_options"
  DROP CONSTRAINT IF EXISTS "tenancy_fee_type_options_tenant_id_fkey";
ALTER TABLE "tenancy_fee_type_options"
  ADD CONSTRAINT "tenancy_fee_type_options_tenant_id_fkey"
  FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "lease_fee_line_items" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "lease_id" UUID NOT NULL,
    "fee_type_option_id" UUID,
    "fee_type_slug" VARCHAR(50) NOT NULL,
    "label" VARCHAR(100) NOT NULL,
    "amount" DECIMAL(12, 2) NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "lease_fee_line_items_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "idx_lease_fee_line_items_tenant"
  ON "lease_fee_line_items"("tenant_id");
CREATE INDEX IF NOT EXISTS "idx_lease_fee_line_items_lease"
  ON "lease_fee_line_items"("lease_id");
CREATE INDEX IF NOT EXISTS "idx_lease_fee_line_items_fee_type"
  ON "lease_fee_line_items"("fee_type_option_id");

ALTER TABLE "lease_fee_line_items"
  DROP CONSTRAINT IF EXISTS "lease_fee_line_items_lease_id_fkey";
ALTER TABLE "lease_fee_line_items"
  ADD CONSTRAINT "lease_fee_line_items_lease_id_fkey"
  FOREIGN KEY ("lease_id") REFERENCES "leases"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "lease_fee_line_items"
  DROP CONSTRAINT IF EXISTS "lease_fee_line_items_tenant_id_fkey";
ALTER TABLE "lease_fee_line_items"
  ADD CONSTRAINT "lease_fee_line_items_tenant_id_fkey"
  FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "lease_fee_line_items"
  DROP CONSTRAINT IF EXISTS "lease_fee_line_items_fee_type_option_id_fkey";
ALTER TABLE "lease_fee_line_items"
  ADD CONSTRAINT "lease_fee_line_items_fee_type_option_id_fkey"
  FOREIGN KEY ("fee_type_option_id") REFERENCES "tenancy_fee_type_options"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "lease_payments"
  ADD COLUMN IF NOT EXISTS "fee_line_item_id" UUID;

CREATE INDEX IF NOT EXISTS "idx_lease_payments_fee_line"
  ON "lease_payments"("fee_line_item_id");

ALTER TABLE "lease_payments"
  DROP CONSTRAINT IF EXISTS "lease_payments_fee_line_item_id_fkey";
ALTER TABLE "lease_payments"
  ADD CONSTRAINT "lease_payments_fee_line_item_id_fkey"
  FOREIGN KEY ("fee_line_item_id") REFERENCES "lease_fee_line_items"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
