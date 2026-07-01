-- CreateEnum
CREATE TYPE "CrmProductType" AS ENUM ('physical', 'service', 'virtual');
CREATE TYPE "CrmStockMovementType" AS ENUM ('purchase', 'sale', 'adjustment', 'return_in', 'return_out', 'transfer_in', 'transfer_out');
CREATE TYPE "CrmInventoryAlertType" AS ENUM ('low_stock', 'out_of_stock', 'reorder_point');

-- CreateTable
CREATE TABLE "crm_product_categories" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "slug" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "crm_product_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "crm_products" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "category_id" UUID,
    "sku" VARCHAR(100) NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "type" "CrmProductType" NOT NULL DEFAULT 'physical',
    "unit" VARCHAR(50) NOT NULL DEFAULT 'unit',
    "price" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "cost_price" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "track_inventory" BOOLEAN NOT NULL DEFAULT true,
    "quantity_on_hand" DECIMAL(15,3) NOT NULL DEFAULT 0,
    "low_stock_threshold" DECIMAL(15,3),
    "reorder_point" DECIMAL(15,3),
    "reorder_quantity" DECIMAL(15,3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "crm_products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "crm_stock_movements" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "created_by_membership_id" UUID,
    "type" "CrmStockMovementType" NOT NULL,
    "quantity" DECIMAL(15,3) NOT NULL,
    "reference" VARCHAR(100),
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "crm_stock_movements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "crm_inventory_alerts" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "type" "CrmInventoryAlertType" NOT NULL,
    "message" VARCHAR(500) NOT NULL,
    "quantity_on_hand" DECIMAL(15,3) NOT NULL,
    "threshold" DECIMAL(15,3),
    "acknowledged_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "crm_inventory_alerts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "uq_crm_product_categories_tenant_slug" ON "crm_product_categories"("tenant_id", "slug");
CREATE INDEX "idx_crm_product_categories_tenant" ON "crm_product_categories"("tenant_id");
CREATE UNIQUE INDEX "uq_crm_products_tenant_sku" ON "crm_products"("tenant_id", "sku");
CREATE INDEX "idx_crm_products_tenant" ON "crm_products"("tenant_id");
CREATE INDEX "idx_crm_products_category" ON "crm_products"("category_id");
CREATE INDEX "idx_crm_stock_movements_tenant" ON "crm_stock_movements"("tenant_id");
CREATE INDEX "idx_crm_stock_movements_product" ON "crm_stock_movements"("product_id");
CREATE INDEX "idx_crm_inventory_alerts_tenant" ON "crm_inventory_alerts"("tenant_id");
CREATE INDEX "idx_crm_inventory_alerts_product" ON "crm_inventory_alerts"("product_id");

-- AddForeignKey
ALTER TABLE "crm_product_categories" ADD CONSTRAINT "crm_product_categories_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "crm_products" ADD CONSTRAINT "crm_products_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "crm_products" ADD CONSTRAINT "crm_products_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "crm_product_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "crm_stock_movements" ADD CONSTRAINT "crm_stock_movements_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "crm_stock_movements" ADD CONSTRAINT "crm_stock_movements_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "crm_products"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "crm_stock_movements" ADD CONSTRAINT "crm_stock_movements_created_by_membership_id_fkey" FOREIGN KEY ("created_by_membership_id") REFERENCES "tenant_memberships"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "crm_inventory_alerts" ADD CONSTRAINT "crm_inventory_alerts_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "crm_inventory_alerts" ADD CONSTRAINT "crm_inventory_alerts_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "crm_products"("id") ON DELETE CASCADE ON UPDATE CASCADE;
