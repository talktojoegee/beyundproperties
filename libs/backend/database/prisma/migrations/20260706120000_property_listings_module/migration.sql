-- CreateEnum
CREATE TYPE "PropertyListingStatus" AS ENUM ('draft', 'published', 'unpublished', 'expired', 'archived', 'sold', 'rented');

-- CreateEnum
CREATE TYPE "PropertyListingType" AS ENUM ('sale', 'rent', 'lease');

-- CreateTable
CREATE TABLE "property_listings" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "property_id" UUID NOT NULL,
    "listing_code" VARCHAR(50),
    "slug" VARCHAR(255) NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "headline" VARCHAR(500),
    "description" TEXT,
    "listing_type" "PropertyListingType" NOT NULL,
    "status" "PropertyListingStatus" NOT NULL DEFAULT 'draft',
    "price" DECIMAL(15,2),
    "rental_price" DECIMAL(15,2),
    "currency" VARCHAR(3) NOT NULL DEFAULT 'NGN',
    "is_featured" BOOLEAN NOT NULL DEFAULT false,
    "featured_until" TIMESTAMPTZ(6),
    "published_at" TIMESTAMPTZ(6),
    "expires_at" TIMESTAMPTZ(6),
    "view_count" INTEGER NOT NULL DEFAULT 0,
    "inquiry_count" INTEGER NOT NULL DEFAULT 0,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "property_listings_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "crm_leads" ADD COLUMN "listing_id" UUID;

-- CreateIndex
CREATE UNIQUE INDEX "uq_property_listings_tenant_slug" ON "property_listings"("tenant_id", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "uq_property_listings_tenant_code" ON "property_listings"("tenant_id", "listing_code");

-- CreateIndex
CREATE INDEX "idx_property_listings_tenant_status" ON "property_listings"("tenant_id", "status");

-- CreateIndex
CREATE INDEX "idx_property_listings_property" ON "property_listings"("property_id");

-- CreateIndex
CREATE INDEX "idx_property_listings_featured" ON "property_listings"("tenant_id", "is_featured", "status");

-- CreateIndex
CREATE INDEX "idx_crm_leads_listing" ON "crm_leads"("listing_id");

-- AddForeignKey
ALTER TABLE "property_listings" ADD CONSTRAINT "property_listings_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_listings" ADD CONSTRAINT "property_listings_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crm_leads" ADD CONSTRAINT "crm_leads_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "property_listings"("id") ON DELETE SET NULL ON UPDATE CASCADE;
