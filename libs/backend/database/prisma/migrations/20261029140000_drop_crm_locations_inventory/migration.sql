-- Remove CRM Locations and Inventory from the product.
-- Invoice line items remain as free-text description / qty / price rows.

ALTER TABLE "crm_invoices" DROP CONSTRAINT IF EXISTS "crm_invoices_location_id_fkey";
ALTER TABLE "crm_invoice_line_items" DROP CONSTRAINT IF EXISTS "crm_invoice_line_items_product_id_fkey";

DROP INDEX IF EXISTS "idx_crm_invoices_location";
DROP INDEX IF EXISTS "idx_crm_invoice_line_items_product";

ALTER TABLE "crm_invoices" DROP COLUMN IF EXISTS "location_id";
ALTER TABLE "crm_invoice_line_items" DROP COLUMN IF EXISTS "product_id";

DROP TABLE IF EXISTS "crm_inventory_alerts" CASCADE;
DROP TABLE IF EXISTS "crm_stock_movements" CASCADE;
DROP TABLE IF EXISTS "crm_product_location_stock" CASCADE;
DROP TABLE IF EXISTS "crm_product_images" CASCADE;
DROP TABLE IF EXISTS "crm_products" CASCADE;
DROP TABLE IF EXISTS "crm_product_categories" CASCADE;
DROP TABLE IF EXISTS "crm_locations" CASCADE;

DROP TYPE IF EXISTS "CrmProductType";
DROP TYPE IF EXISTS "CrmStockMovementType";
DROP TYPE IF EXISTS "CrmInventoryAlertType";
