CREATE TYPE "MaintenanceRequestStatus_new" AS ENUM ('open', 'in_progress', 'in_review', 'resolved', 'closed');

ALTER TABLE "maintenance_requests" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "maintenance_requests"
  ALTER COLUMN "status" TYPE "MaintenanceRequestStatus_new"
  USING ("status"::text::"MaintenanceRequestStatus_new");
ALTER TABLE "maintenance_requests" ALTER COLUMN "status" SET DEFAULT 'open';

DROP TYPE "MaintenanceRequestStatus";
ALTER TYPE "MaintenanceRequestStatus_new" RENAME TO "MaintenanceRequestStatus";

CREATE TYPE "MaintenanceFrequency" AS ENUM ('weekly', 'monthly', 'quarterly', 'yearly');

CREATE TABLE "maintenance_schedules" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "resident_id" UUID NOT NULL,
    "lease_id" UUID,
    "title" VARCHAR(160) NOT NULL,
    "category" VARCHAR(40) NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "priority" "MaintenancePriority" NOT NULL DEFAULT 'normal',
    "frequency" "MaintenanceFrequency" NOT NULL,
    "next_due_on" DATE NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "maintenance_schedules_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "idx_maintenance_schedules_tenant_resident" ON "maintenance_schedules"("tenant_id", "resident_id");

ALTER TABLE "maintenance_schedules" ADD CONSTRAINT "maintenance_schedules_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "maintenance_schedules" ADD CONSTRAINT "maintenance_schedules_resident_id_fkey" FOREIGN KEY ("resident_id") REFERENCES "residents"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "maintenance_schedules" ADD CONSTRAINT "maintenance_schedules_lease_id_fkey" FOREIGN KEY ("lease_id") REFERENCES "leases"("id") ON DELETE SET NULL ON UPDATE CASCADE;

INSERT INTO "maintenance_schedules" (
    "id", "tenant_id", "resident_id", "lease_id", "title", "category", "description",
    "priority", "frequency", "next_due_on", "active", "created_at", "updated_at"
)
SELECT
    gen_random_uuid(),
    resident."tenant_id",
    resident."id",
    lease."id",
    'Quarterly air-conditioner service',
    'hvac',
    'Service the split units before the hot season. The property manager books the visit.',
    'normal',
    'quarterly',
    DATE '2027-03-01',
    true,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "residents" resident
LEFT JOIN LATERAL (
    SELECT "id" FROM "leases"
    WHERE "resident_id" = resident."id" AND "status" = 'active'
    ORDER BY "start_date" DESC
    LIMIT 1
) lease ON true
WHERE resident."portal_code" = 'TN-100001';
