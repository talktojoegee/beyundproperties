CREATE TABLE "property_kind_options" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "slug" VARCHAR(50) NOT NULL,
    "label" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_system" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "property_kind_options_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "uq_property_kind_options_tenant_slug" ON "property_kind_options"("tenant_id", "slug");
CREATE INDEX "idx_property_kind_options_tenant" ON "property_kind_options"("tenant_id");

ALTER TABLE "property_kind_options" ADD CONSTRAINT "property_kind_options_tenant_id_fkey"
    FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "property_category_options" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "slug" VARCHAR(50) NOT NULL,
    "label" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_system" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "property_category_options_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "uq_property_category_options_tenant_slug" ON "property_category_options"("tenant_id", "slug");
CREATE INDEX "idx_property_category_options_tenant" ON "property_category_options"("tenant_id");

ALTER TABLE "property_category_options" ADD CONSTRAINT "property_category_options_tenant_id_fkey"
    FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "properties" ADD COLUMN "kind" VARCHAR(50);
ALTER TABLE "properties" ADD COLUMN "category" VARCHAR(50);
