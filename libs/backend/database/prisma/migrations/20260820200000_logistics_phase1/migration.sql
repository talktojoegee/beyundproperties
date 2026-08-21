-- CreateEnum
CREATE TYPE "LogisticsShipmentStatus" AS ENUM (
  'draft',
  'created',
  'awaiting_pickup',
  'rider_assigned',
  'pickup_in_progress',
  'picked_up',
  'at_origin_hub',
  'in_transit',
  'at_destination_hub',
  'assigned_for_delivery',
  'out_for_delivery',
  'delivery_attempted',
  'delivered',
  'delivery_failed',
  'rescheduled',
  'returned',
  'cancelled',
  'lost',
  'damaged'
);

CREATE TYPE "LogisticsPaymentStatus" AS ENUM (
  'unpaid',
  'partial',
  'paid',
  'refunded',
  'not_applicable'
);

CREATE TYPE "LogisticsCodStatus" AS ENUM (
  'not_applicable',
  'pending',
  'assigned',
  'collected',
  'partially_collected',
  'failed',
  'refunded',
  'settled'
);

CREATE TYPE "LogisticsPriority" AS ENUM ('standard', 'express', 'same_day');

CREATE TYPE "LogisticsPackageType" AS ENUM (
  'document',
  'parcel',
  'fragile',
  'perishable',
  'bulk',
  'other'
);

-- CreateTable
CREATE TABLE "logistics_settings" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "tracking_prefix" VARCHAR(16) NOT NULL DEFAULT 'LGS',
    "currency_code" VARCHAR(3) NOT NULL DEFAULT 'NGN',
    "default_country" VARCHAR(2) NOT NULL DEFAULT 'NG',
    "allow_cod" BOOLEAN NOT NULL DEFAULT true,
    "require_weight" BOOLEAN NOT NULL DEFAULT false,
    "require_dimensions" BOOLEAN NOT NULL DEFAULT false,
    "allow_insurance" BOOLEAN NOT NULL DEFAULT true,
    "max_delivery_attempts" INTEGER NOT NULL DEFAULT 3,
    "require_pod_signature" BOOLEAN NOT NULL DEFAULT false,
    "require_pod_photo" BOOLEAN NOT NULL DEFAULT false,
    "require_pod_otp" BOOLEAN NOT NULL DEFAULT false,
    "sequence_date" VARCHAR(8),
    "daily_sequence" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "logistics_settings_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "logistics_shipments" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "tracking_number" VARCHAR(64) NOT NULL,
    "shipment_reference" VARCHAR(100),
    "order_reference" VARCHAR(100),
    "status" "LogisticsShipmentStatus" NOT NULL DEFAULT 'draft',
    "priority" "LogisticsPriority" NOT NULL DEFAULT 'standard',
    "package_type" "LogisticsPackageType" NOT NULL DEFAULT 'parcel',
    "package_description" TEXT,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "weight_kg" DECIMAL(12,3),
    "length_cm" DECIMAL(12,2),
    "width_cm" DECIMAL(12,2),
    "height_cm" DECIMAL(12,2),
    "declared_value" DECIMAL(15,2),
    "delivery_fee" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "insurance_fee" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "cod_amount" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "payment_status" "LogisticsPaymentStatus" NOT NULL DEFAULT 'unpaid',
    "cod_status" "LogisticsCodStatus" NOT NULL DEFAULT 'not_applicable',
    "currency_code" VARCHAR(3) NOT NULL DEFAULT 'NGN',
    "current_location" VARCHAR(255),
    "sender_name" VARCHAR(255) NOT NULL,
    "sender_phone" VARCHAR(40) NOT NULL,
    "sender_email" VARCHAR(255),
    "sender_address_line1" VARCHAR(255) NOT NULL,
    "sender_address_line2" VARCHAR(255),
    "sender_landmark" VARCHAR(255),
    "sender_city" VARCHAR(120),
    "sender_state" VARCHAR(120),
    "sender_lga" VARCHAR(120),
    "sender_country" VARCHAR(2) NOT NULL DEFAULT 'NG',
    "sender_lat" DECIMAL(10,8),
    "sender_lng" DECIMAL(11,8),
    "recipient_name" VARCHAR(255) NOT NULL,
    "recipient_phone" VARCHAR(40) NOT NULL,
    "recipient_email" VARCHAR(255),
    "recipient_address_line1" VARCHAR(255) NOT NULL,
    "recipient_address_line2" VARCHAR(255),
    "recipient_landmark" VARCHAR(255),
    "recipient_city" VARCHAR(120),
    "recipient_state" VARCHAR(120),
    "recipient_lga" VARCHAR(120),
    "recipient_country" VARCHAR(2) NOT NULL DEFAULT 'NG',
    "recipient_lat" DECIMAL(10,8),
    "recipient_lng" DECIMAL(11,8),
    "pickup_at" TIMESTAMPTZ(6),
    "expected_delivery_at" TIMESTAMPTZ(6),
    "actual_delivery_at" TIMESTAMPTZ(6),
    "notes" TEXT,
    "special_instructions" TEXT,
    "failure_reason" VARCHAR(255),
    "created_by_membership_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "logistics_shipments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "logistics_shipment_items" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "shipment_id" UUID NOT NULL,
    "description" VARCHAR(255) NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "weight_kg" DECIMAL(12,3),
    "declared_value" DECIMAL(15,2),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "logistics_shipment_items_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "logistics_tracking_events" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "shipment_id" UUID NOT NULL,
    "previous_status" "LogisticsShipmentStatus",
    "new_status" "LogisticsShipmentStatus" NOT NULL,
    "location" VARCHAR(255),
    "reason" VARCHAR(255),
    "notes" TEXT,
    "actor_membership_id" UUID,
    "actor_label" VARCHAR(255),
    "latitude" DECIMAL(10,8),
    "longitude" DECIMAL(11,8),
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "logistics_tracking_events_pkey" PRIMARY KEY ("id")
);

-- Indexes
CREATE UNIQUE INDEX "logistics_settings_tenant_id_key" ON "logistics_settings"("tenant_id");
CREATE UNIQUE INDEX "logistics_shipments_tracking_number_key" ON "logistics_shipments"("tracking_number");
CREATE INDEX "idx_logistics_shipments_tenant_status" ON "logistics_shipments"("tenant_id", "status");
CREATE INDEX "idx_logistics_shipments_tenant_created" ON "logistics_shipments"("tenant_id", "created_at" DESC);
CREATE INDEX "idx_logistics_shipments_tenant_recipient_phone" ON "logistics_shipments"("tenant_id", "recipient_phone");
CREATE INDEX "idx_logistics_shipments_tenant_sender_phone" ON "logistics_shipments"("tenant_id", "sender_phone");
CREATE INDEX "idx_logistics_shipment_items_tenant_shipment" ON "logistics_shipment_items"("tenant_id", "shipment_id");
CREATE INDEX "idx_logistics_tracking_events_shipment" ON "logistics_tracking_events"("tenant_id", "shipment_id", "created_at");
CREATE INDEX "idx_logistics_tracking_events_tenant" ON "logistics_tracking_events"("tenant_id", "created_at" DESC);

-- FKs
ALTER TABLE "logistics_settings" ADD CONSTRAINT "logistics_settings_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "logistics_shipments" ADD CONSTRAINT "logistics_shipments_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "logistics_shipments" ADD CONSTRAINT "logistics_shipments_created_by_membership_id_fkey" FOREIGN KEY ("created_by_membership_id") REFERENCES "tenant_memberships"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "logistics_shipment_items" ADD CONSTRAINT "logistics_shipment_items_shipment_id_fkey" FOREIGN KEY ("shipment_id") REFERENCES "logistics_shipments"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "logistics_tracking_events" ADD CONSTRAINT "logistics_tracking_events_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "logistics_tracking_events" ADD CONSTRAINT "logistics_tracking_events_shipment_id_fkey" FOREIGN KEY ("shipment_id") REFERENCES "logistics_shipments"("id") ON DELETE CASCADE ON UPDATE CASCADE;
