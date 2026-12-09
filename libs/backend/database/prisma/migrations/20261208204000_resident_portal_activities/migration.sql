CREATE TYPE "ResidentPortalActivityKind" AS ENUM ('login', 'logout', 'password_changed');

CREATE TABLE "resident_portal_activities" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "resident_id" UUID NOT NULL,
    "kind" "ResidentPortalActivityKind" NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "resident_portal_activities_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "idx_resident_portal_activities_resident" ON "resident_portal_activities"("tenant_id", "resident_id", "created_at");

ALTER TABLE "resident_portal_activities" ADD CONSTRAINT "resident_portal_activities_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "resident_portal_activities" ADD CONSTRAINT "resident_portal_activities_resident_id_fkey" FOREIGN KEY ("resident_id") REFERENCES "residents"("id") ON DELETE CASCADE ON UPDATE CASCADE;
