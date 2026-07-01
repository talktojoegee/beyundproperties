-- AlterEnum
ALTER TYPE "CrmInvoiceStatus" ADD VALUE IF NOT EXISTS 'partly_paid' AFTER 'sent';

-- CrmLocation
CREATE TABLE "crm_locations" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "slug" VARCHAR(100) NOT NULL,
    "code" VARCHAR(50),
    "address_line1" VARCHAR(255),
    "address_line2" VARCHAR(255),
    "city" VARCHAR(100),
    "state" VARCHAR(100),
    "country" VARCHAR(100),
    "postal_code" VARCHAR(20),
    "phone" VARCHAR(50),
    "email" VARCHAR(255),
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "crm_locations_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "uq_crm_locations_tenant_slug" ON "crm_locations"("tenant_id", "slug");
CREATE INDEX "idx_crm_locations_tenant" ON "crm_locations"("tenant_id");

ALTER TABLE "crm_locations" ADD CONSTRAINT "crm_locations_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Invoice extensions
ALTER TABLE "crm_invoices" ADD COLUMN "location_id" UUID;
ALTER TABLE "crm_invoices" ADD COLUMN "paid_amount" DECIMAL(15,2) NOT NULL DEFAULT 0;
ALTER TABLE "crm_invoices" ADD COLUMN "invoice_date" DATE;

CREATE INDEX "idx_crm_invoices_location" ON "crm_invoices"("location_id");
ALTER TABLE "crm_invoices" ADD CONSTRAINT "crm_invoices_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "crm_locations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Invoice line items
CREATE TABLE "crm_invoice_line_items" (
    "id" UUID NOT NULL,
    "invoice_id" UUID NOT NULL,
    "product_id" UUID,
    "description" VARCHAR(500) NOT NULL,
    "quantity" DECIMAL(15,3) NOT NULL,
    "unit_price" DECIMAL(15,2) NOT NULL,
    "tax_amount" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "line_total" DECIMAL(15,2) NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "crm_invoice_line_items_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "idx_crm_invoice_line_items_invoice" ON "crm_invoice_line_items"("invoice_id");
CREATE INDEX "idx_crm_invoice_line_items_product" ON "crm_invoice_line_items"("product_id");

ALTER TABLE "crm_invoice_line_items" ADD CONSTRAINT "crm_invoice_line_items_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "crm_invoices"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "crm_invoice_line_items" ADD CONSTRAINT "crm_invoice_line_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "crm_products"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Product category default flag
ALTER TABLE "crm_product_categories" ADD COLUMN "is_default" BOOLEAN NOT NULL DEFAULT false;

-- Product slug and virtual download fields
ALTER TABLE "crm_products" ADD COLUMN "slug" VARCHAR(255);
ALTER TABLE "crm_products" ADD COLUMN "download_url" VARCHAR(2048);
ALTER TABLE "crm_products" ADD COLUMN "download_file_path" VARCHAR(500);

UPDATE "crm_products"
SET "slug" = LOWER(REGEXP_REPLACE(REGEXP_REPLACE("name", '[^a-zA-Z0-9]+', '-', 'g'), '(^-|-$)', '', 'g'))
WHERE "slug" IS NULL;

UPDATE "crm_products" p
SET "slug" = p."slug" || '-' || SUBSTRING(p."id"::text, 1, 8)
WHERE p."id" IN (
  SELECT p2."id"
  FROM "crm_products" p2
  JOIN "crm_products" p3 ON p2."tenant_id" = p3."tenant_id" AND p2."slug" = p3."slug" AND p2."id" <> p3."id"
);

ALTER TABLE "crm_products" ALTER COLUMN "slug" SET NOT NULL;
CREATE UNIQUE INDEX "uq_crm_products_tenant_slug" ON "crm_products"("tenant_id", "slug");

-- Product images
CREATE TABLE "crm_product_images" (
    "id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "file_path" VARCHAR(500) NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "crm_product_images_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "idx_crm_product_images_product" ON "crm_product_images"("product_id");
ALTER TABLE "crm_product_images" ADD CONSTRAINT "crm_product_images_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "crm_products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Per-location stock
CREATE TABLE "crm_product_location_stock" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "quantity_on_hand" DECIMAL(15,3) NOT NULL DEFAULT 0,

    CONSTRAINT "crm_product_location_stock_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "uq_crm_product_location_stock" ON "crm_product_location_stock"("product_id", "location_id");
CREATE INDEX "idx_crm_product_location_stock_tenant" ON "crm_product_location_stock"("tenant_id");

ALTER TABLE "crm_product_location_stock" ADD CONSTRAINT "crm_product_location_stock_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "crm_product_location_stock" ADD CONSTRAINT "crm_product_location_stock_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "crm_products"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "crm_product_location_stock" ADD CONSTRAINT "crm_product_location_stock_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "crm_locations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Stock movement locations
ALTER TABLE "crm_stock_movements" ADD COLUMN "location_id" UUID;
ALTER TABLE "crm_stock_movements" ADD COLUMN "from_location_id" UUID;
ALTER TABLE "crm_stock_movements" ADD COLUMN "to_location_id" UUID;

CREATE INDEX "idx_crm_stock_movements_location" ON "crm_stock_movements"("location_id");

ALTER TABLE "crm_stock_movements" ADD CONSTRAINT "crm_stock_movements_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "crm_locations"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "crm_stock_movements" ADD CONSTRAINT "crm_stock_movements_from_location_id_fkey" FOREIGN KEY ("from_location_id") REFERENCES "crm_locations"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "crm_stock_movements" ADD CONSTRAINT "crm_stock_movements_to_location_id_fkey" FOREIGN KEY ("to_location_id") REFERENCES "crm_locations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Seed default category and location per tenant
INSERT INTO "crm_product_categories" ("id", "tenant_id", "name", "slug", "description", "sort_order", "is_default", "created_at", "updated_at")
SELECT gen_random_uuid(), t."id", 'Unknown category', 'unknown-category', 'Default category for uncategorized products', 0, true, NOW(), NOW()
FROM "tenants" t
WHERE NOT EXISTS (
  SELECT 1 FROM "crm_product_categories" c WHERE c."tenant_id" = t."id" AND c."is_default" = true
);

INSERT INTO "crm_locations" ("id", "tenant_id", "name", "slug", "code", "is_default", "is_active", "created_at", "updated_at")
SELECT gen_random_uuid(), t."id", 'Main location', 'main-location', 'MAIN', true, true, NOW(), NOW()
FROM "tenants" t
WHERE NOT EXISTS (
  SELECT 1 FROM "crm_locations" l WHERE l."tenant_id" = t."id" AND l."is_default" = true
);
