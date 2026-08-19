-- Property estates / communities
CREATE TABLE "property_estates" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "slug" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "city" VARCHAR(100),
    "state" VARCHAR(100),
    "country" VARCHAR(2) NOT NULL DEFAULT 'NG',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "property_estates_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "uq_property_estates_tenant_slug" ON "property_estates"("tenant_id", "slug");
CREATE INDEX "idx_property_estates_tenant" ON "property_estates"("tenant_id");

ALTER TABLE "property_estates" ADD CONSTRAINT "property_estates_tenant_id_fkey"
    FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "properties" ADD COLUMN "estate_id" UUID;

CREATE INDEX "idx_properties_estate" ON "properties"("estate_id");

ALTER TABLE "properties" ADD CONSTRAINT "properties_estate_id_fkey"
    FOREIGN KEY ("estate_id") REFERENCES "property_estates"("id") ON DELETE SET NULL ON UPDATE CASCADE;
