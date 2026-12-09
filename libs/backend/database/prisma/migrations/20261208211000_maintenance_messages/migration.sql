CREATE TYPE "MaintenanceMessageAuthor" AS ENUM ('resident', 'staff');

CREATE TABLE "maintenance_messages" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "request_id" UUID NOT NULL,
    "author" "MaintenanceMessageAuthor" NOT NULL,
    "body" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "maintenance_messages_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "idx_maintenance_messages_request" ON "maintenance_messages"("tenant_id", "request_id", "created_at");

ALTER TABLE "maintenance_messages" ADD CONSTRAINT "maintenance_messages_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "maintenance_messages" ADD CONSTRAINT "maintenance_messages_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "maintenance_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "maintenance_messages" ("id", "tenant_id", "request_id", "author", "body", "created_at")
SELECT gen_random_uuid(), "tenant_id", "id", 'resident', "description", "created_at"
FROM "maintenance_requests";
