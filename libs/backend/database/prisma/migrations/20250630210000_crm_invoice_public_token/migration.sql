-- AlterTable
ALTER TABLE "crm_invoices" ADD COLUMN "public_token" VARCHAR(64);
UPDATE "crm_invoices" SET "public_token" = gen_random_uuid()::text WHERE "public_token" IS NULL;
ALTER TABLE "crm_invoices" ALTER COLUMN "public_token" SET NOT NULL;

ALTER TABLE "crm_invoices" ADD COLUMN "created_by_membership_id" UUID;

-- CreateIndex
CREATE UNIQUE INDEX "crm_invoices_public_token_key" ON "crm_invoices"("public_token");
CREATE INDEX "idx_crm_invoices_created_by" ON "crm_invoices"("created_by_membership_id");

-- AddForeignKey
ALTER TABLE "crm_invoices" ADD CONSTRAINT "crm_invoices_created_by_membership_id_fkey" FOREIGN KEY ("created_by_membership_id") REFERENCES "tenant_memberships"("id") ON DELETE SET NULL ON UPDATE CASCADE;
