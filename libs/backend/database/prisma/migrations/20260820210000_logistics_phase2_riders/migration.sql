-- CreateEnum
CREATE TYPE "LogisticsRiderStatus" AS ENUM (
  'active',
  'inactive',
  'suspended',
  'on_leave',
  'offline',
  'available',
  'busy'
);

CREATE TYPE "LogisticsVehicleType" AS ENUM (
  'motorcycle',
  'car',
  'van',
  'truck',
  'bicycle',
  'other'
);

CREATE TYPE "LogisticsDeliveryAttemptOutcome" AS ENUM (
  'delivered',
  'failed',
  'rescheduled',
  'returned'
);

-- CreateTable
CREATE TABLE "logistics_riders" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "rider_code" VARCHAR(50),
    "first_name" VARCHAR(100) NOT NULL,
    "last_name" VARCHAR(100) NOT NULL,
    "phone" VARCHAR(40) NOT NULL,
    "email" VARCHAR(255),
    "address" VARCHAR(255),
    "status" "LogisticsRiderStatus" NOT NULL DEFAULT 'available',
    "vehicle_type" "LogisticsVehicleType" NOT NULL DEFAULT 'motorcycle',
    "vehicle_registration" VARCHAR(50),
    "vehicle_model" VARCHAR(100),
    "license_number" VARCHAR(100),
    "license_expiry" DATE,
    "id_type" VARCHAR(50),
    "id_number" VARCHAR(100),
    "emergency_contact_name" VARCHAR(255),
    "emergency_contact_phone" VARCHAR(40),
    "bank_name" VARCHAR(100),
    "bank_account_name" VARCHAR(255),
    "bank_account_number" VARCHAR(50),
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "logistics_riders_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "logistics_delivery_attempts" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "shipment_id" UUID NOT NULL,
    "rider_id" UUID,
    "attempt_number" INTEGER NOT NULL,
    "outcome" "LogisticsDeliveryAttemptOutcome" NOT NULL,
    "failure_reason" VARCHAR(255),
    "notes" TEXT,
    "location" VARCHAR(255),
    "latitude" DECIMAL(10,8),
    "longitude" DECIMAL(11,8),
    "attempted_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "logistics_delivery_attempts_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "logistics_shipments"
  ADD COLUMN "delivery_attempt_count" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "assigned_rider_id" UUID;

-- Indexes
CREATE UNIQUE INDEX "uq_logistics_riders_tenant_code" ON "logistics_riders"("tenant_id", "rider_code");
CREATE INDEX "idx_logistics_riders_tenant_status" ON "logistics_riders"("tenant_id", "status");
CREATE INDEX "idx_logistics_riders_tenant_phone" ON "logistics_riders"("tenant_id", "phone");
CREATE INDEX "idx_logistics_delivery_attempts_shipment" ON "logistics_delivery_attempts"("tenant_id", "shipment_id");
CREATE INDEX "idx_logistics_shipments_tenant_rider" ON "logistics_shipments"("tenant_id", "assigned_rider_id");

-- FKs
ALTER TABLE "logistics_riders" ADD CONSTRAINT "logistics_riders_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "logistics_shipments" ADD CONSTRAINT "logistics_shipments_assigned_rider_id_fkey" FOREIGN KEY ("assigned_rider_id") REFERENCES "logistics_riders"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "logistics_delivery_attempts" ADD CONSTRAINT "logistics_delivery_attempts_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "logistics_delivery_attempts" ADD CONSTRAINT "logistics_delivery_attempts_shipment_id_fkey" FOREIGN KEY ("shipment_id") REFERENCES "logistics_shipments"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "logistics_delivery_attempts" ADD CONSTRAINT "logistics_delivery_attempts_rider_id_fkey" FOREIGN KEY ("rider_id") REFERENCES "logistics_riders"("id") ON DELETE SET NULL ON UPDATE CASCADE;
