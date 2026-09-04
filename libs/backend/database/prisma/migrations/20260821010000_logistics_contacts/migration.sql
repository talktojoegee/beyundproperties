-- Logistics address book (saved senders / receivers)
CREATE TYPE "LogisticsContactRole" AS ENUM ('sender', 'recipient', 'both');

CREATE TABLE "logistics_contacts" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "role" "LogisticsContactRole" NOT NULL DEFAULT 'both',
    "name" VARCHAR(255) NOT NULL,
    "phone" VARCHAR(40) NOT NULL,
    "email" VARCHAR(255),
    "address_line1" VARCHAR(255) NOT NULL,
    "address_line2" VARCHAR(255),
    "landmark" VARCHAR(255),
    "city" VARCHAR(120),
    "state" VARCHAR(120),
    "lga" VARCHAR(120),
    "country" VARCHAR(2) NOT NULL DEFAULT 'NG',
    "lat" DECIMAL(10,7),
    "lng" DECIMAL(10,7),
    "notes" TEXT,
    "last_used_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "logistics_contacts_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "idx_logistics_contacts_name" ON "logistics_contacts"("tenant_id", "name");
CREATE INDEX "idx_logistics_contacts_phone" ON "logistics_contacts"("tenant_id", "phone");
CREATE INDEX "idx_logistics_contacts_role" ON "logistics_contacts"("tenant_id", "role");

ALTER TABLE "logistics_contacts" ADD CONSTRAINT "logistics_contacts_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
