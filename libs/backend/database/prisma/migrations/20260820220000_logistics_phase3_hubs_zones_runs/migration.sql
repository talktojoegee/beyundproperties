CREATE TYPE "LogisticsHubStatus" AS ENUM ('active', 'inactive');
CREATE TYPE "LogisticsDeliveryRunStatus" AS ENUM ('draft', 'assigned', 'in_progress', 'completed', 'cancelled');

CREATE TABLE "logistics_hubs" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "phone" VARCHAR(40),
    "email" VARCHAR(255),
    "address_line1" VARCHAR(255) NOT NULL,
    "address_line2" VARCHAR(255),
    "landmark" VARCHAR(255),
    "city" VARCHAR(120),
    "state" VARCHAR(120),
    "lga" VARCHAR(120),
    "country" VARCHAR(2) NOT NULL DEFAULT 'NG',
    "latitude" DECIMAL(10,8),
    "longitude" DECIMAL(11,8),
    "manager_name" VARCHAR(255),
    "status" "LogisticsHubStatus" NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "logistics_hubs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "logistics_zones" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "state" VARCHAR(120),
    "lga" VARCHAR(120),
    "coverage_description" TEXT,
    "base_delivery_fee" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "additional_fee" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "estimated_hours" INTEGER,
    "hub_id" UUID,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "logistics_zones_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "logistics_delivery_runs" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "run_number" VARCHAR(64) NOT NULL,
    "status" "LogisticsDeliveryRunStatus" NOT NULL DEFAULT 'draft',
    "rider_id" UUID,
    "hub_id" UUID,
    "vehicle_label" VARCHAR(100),
    "notes" TEXT,
    "started_at" TIMESTAMPTZ(6),
    "completed_at" TIMESTAMPTZ(6),
    "distance_km" DECIMAL(12,2),
    "successful_count" INTEGER NOT NULL DEFAULT 0,
    "failed_count" INTEGER NOT NULL DEFAULT 0,
    "cod_collected_amount" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "logistics_delivery_runs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "logistics_delivery_run_shipments" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "run_id" UUID NOT NULL,
    "shipment_id" UUID NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "logistics_delivery_run_shipments_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "logistics_shipments"
  ADD COLUMN "current_hub_id" UUID,
  ADD COLUMN "destination_zone_id" UUID;

ALTER TABLE "logistics_riders" ADD COLUMN "hub_id" UUID;

CREATE UNIQUE INDEX "uq_logistics_hubs_tenant_code" ON "logistics_hubs"("tenant_id", "code");
CREATE INDEX "idx_logistics_hubs_tenant_status" ON "logistics_hubs"("tenant_id", "status");
CREATE UNIQUE INDEX "uq_logistics_zones_tenant_code" ON "logistics_zones"("tenant_id", "code");
CREATE INDEX "idx_logistics_zones_tenant_active" ON "logistics_zones"("tenant_id", "is_active");
CREATE UNIQUE INDEX "uq_logistics_delivery_runs_tenant_number" ON "logistics_delivery_runs"("tenant_id", "run_number");
CREATE INDEX "idx_logistics_delivery_runs_tenant_status" ON "logistics_delivery_runs"("tenant_id", "status");
CREATE UNIQUE INDEX "uq_logistics_run_shipment" ON "logistics_delivery_run_shipments"("run_id", "shipment_id");
CREATE INDEX "idx_logistics_run_shipments_run" ON "logistics_delivery_run_shipments"("tenant_id", "run_id");
CREATE INDEX "idx_logistics_shipments_tenant_hub" ON "logistics_shipments"("tenant_id", "current_hub_id");
CREATE INDEX "idx_logistics_shipments_tenant_zone" ON "logistics_shipments"("tenant_id", "destination_zone_id");
CREATE INDEX "idx_logistics_riders_tenant_hub" ON "logistics_riders"("tenant_id", "hub_id");

ALTER TABLE "logistics_hubs" ADD CONSTRAINT "logistics_hubs_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "logistics_zones" ADD CONSTRAINT "logistics_zones_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "logistics_zones" ADD CONSTRAINT "logistics_zones_hub_id_fkey" FOREIGN KEY ("hub_id") REFERENCES "logistics_hubs"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "logistics_delivery_runs" ADD CONSTRAINT "logistics_delivery_runs_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "logistics_delivery_runs" ADD CONSTRAINT "logistics_delivery_runs_rider_id_fkey" FOREIGN KEY ("rider_id") REFERENCES "logistics_riders"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "logistics_delivery_runs" ADD CONSTRAINT "logistics_delivery_runs_hub_id_fkey" FOREIGN KEY ("hub_id") REFERENCES "logistics_hubs"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "logistics_delivery_run_shipments" ADD CONSTRAINT "logistics_delivery_run_shipments_run_id_fkey" FOREIGN KEY ("run_id") REFERENCES "logistics_delivery_runs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "logistics_delivery_run_shipments" ADD CONSTRAINT "logistics_delivery_run_shipments_shipment_id_fkey" FOREIGN KEY ("shipment_id") REFERENCES "logistics_shipments"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "logistics_shipments" ADD CONSTRAINT "logistics_shipments_current_hub_id_fkey" FOREIGN KEY ("current_hub_id") REFERENCES "logistics_hubs"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "logistics_shipments" ADD CONSTRAINT "logistics_shipments_destination_zone_id_fkey" FOREIGN KEY ("destination_zone_id") REFERENCES "logistics_zones"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "logistics_riders" ADD CONSTRAINT "logistics_riders_hub_id_fkey" FOREIGN KEY ("hub_id") REFERENCES "logistics_hubs"("id") ON DELETE SET NULL ON UPDATE CASCADE;
