CREATE TYPE "MaintenancePriority" AS ENUM ('low', 'normal', 'urgent');

CREATE TYPE "MaintenanceRequestStatus" AS ENUM ('open', 'in_progress', 'resolved', 'closed');

CREATE TABLE "maintenance_requests" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "resident_id" UUID NOT NULL,
    "lease_id" UUID,
    "title" VARCHAR(160) NOT NULL,
    "category" VARCHAR(40) NOT NULL,
    "description" TEXT NOT NULL,
    "priority" "MaintenancePriority" NOT NULL DEFAULT 'normal',
    "status" "MaintenanceRequestStatus" NOT NULL DEFAULT 'open',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "maintenance_requests_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "idx_maintenance_requests_tenant_resident" ON "maintenance_requests"("tenant_id", "resident_id");

ALTER TABLE "maintenance_requests" ADD CONSTRAINT "maintenance_requests_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "maintenance_requests" ADD CONSTRAINT "maintenance_requests_resident_id_fkey" FOREIGN KEY ("resident_id") REFERENCES "residents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "maintenance_requests" ADD CONSTRAINT "maintenance_requests_lease_id_fkey" FOREIGN KEY ("lease_id") REFERENCES "leases"("id") ON DELETE SET NULL ON UPDATE CASCADE;
