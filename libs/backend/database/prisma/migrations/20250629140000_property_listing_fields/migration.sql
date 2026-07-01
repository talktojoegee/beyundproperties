-- Extend property types
ALTER TYPE "PropertyType" ADD VALUE IF NOT EXISTS 'apartment';
ALTER TYPE "PropertyType" ADD VALUE IF NOT EXISTS 'house';
ALTER TYPE "PropertyType" ADD VALUE IF NOT EXISTS 'land';
ALTER TYPE "PropertyType" ADD VALUE IF NOT EXISTS 'warehouse';
ALTER TYPE "PropertyType" ADD VALUE IF NOT EXISTS 'condo';

-- Listing & detail fields
ALTER TABLE "properties"
  ADD COLUMN IF NOT EXISTS "property_code" VARCHAR(50),
  ADD COLUMN IF NOT EXISTS "description" TEXT,
  ADD COLUMN IF NOT EXISTS "listing_price" DECIMAL(15, 2),
  ADD COLUMN IF NOT EXISTS "rental_price" DECIMAL(15, 2),
  ADD COLUMN IF NOT EXISTS "bedrooms" INTEGER,
  ADD COLUMN IF NOT EXISTS "bathrooms" DECIMAL(3, 1),
  ADD COLUMN IF NOT EXISTS "area_sqft" DECIMAL(12, 2),
  ADD COLUMN IF NOT EXISTS "year_built" INTEGER,
  ADD COLUMN IF NOT EXISTS "amenities" JSONB NOT NULL DEFAULT '[]';

CREATE UNIQUE INDEX IF NOT EXISTS "uq_properties_tenant_code"
  ON "properties" ("tenant_id", "property_code")
  WHERE "property_code" IS NOT NULL;

CREATE TABLE IF NOT EXISTS "property_images" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id" UUID NOT NULL,
  "property_id" UUID NOT NULL,
  "file_path" VARCHAR(500) NOT NULL,
  "file_name" VARCHAR(255) NOT NULL,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "is_primary" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "property_images_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "property_images_property_id_fkey"
    FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "idx_property_images_property" ON "property_images" ("property_id");
CREATE INDEX IF NOT EXISTS "idx_property_images_tenant" ON "property_images" ("tenant_id");
