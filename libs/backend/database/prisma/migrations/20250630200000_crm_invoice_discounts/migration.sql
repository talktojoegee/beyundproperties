-- AlterTable
ALTER TABLE "crm_invoices" ADD COLUMN "discount_amount" DECIMAL(15,2) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "crm_invoice_line_items" ADD COLUMN "discount_amount" DECIMAL(15,2) NOT NULL DEFAULT 0;
