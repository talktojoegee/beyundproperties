CREATE TYPE "PropertyOwnershipEventType" AS ENUM ('allocated', 'updated', 'transferred', 'removed');

ALTER TABLE "property_owners"
  ADD COLUMN "allocated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE TABLE "property_ownership_events" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "property_id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "from_owner_id" UUID,
    "event_type" "PropertyOwnershipEventType" NOT NULL,
    "ownership_pct" DECIMAL(5,2) NOT NULL,
    "previous_pct" DECIMAL(5,2),
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "property_ownership_events_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "idx_property_ownership_events_tenant" ON "property_ownership_events"("tenant_id");
CREATE INDEX "idx_property_ownership_events_property" ON "property_ownership_events"("property_id");
CREATE INDEX "idx_property_ownership_events_owner" ON "property_ownership_events"("owner_id");

ALTER TABLE "property_ownership_events" ADD CONSTRAINT "property_ownership_events_tenant_id_fkey"
    FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "property_ownership_events" ADD CONSTRAINT "property_ownership_events_property_id_fkey"
    FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "property_ownership_events" ADD CONSTRAINT "property_ownership_events_owner_id_fkey"
    FOREIGN KEY ("owner_id") REFERENCES "owners"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "property_ownership_events" ADD CONSTRAINT "property_ownership_events_from_owner_id_fkey"
    FOREIGN KEY ("from_owner_id") REFERENCES "owners"("id") ON DELETE SET NULL ON UPDATE CASCADE;
