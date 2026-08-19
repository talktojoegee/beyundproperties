-- AlterTable
ALTER TABLE "crm_contacts" ADD COLUMN "means_of_identification" VARCHAR(80),
ADD COLUMN "id_number" VARCHAR(100),
ADD COLUMN "profile_picture_path" VARCHAR(500);

-- CreateTable
CREATE TABLE "crm_contact_documents" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "contact_id" UUID NOT NULL,
    "document_type" VARCHAR(120) NOT NULL,
    "file_name" VARCHAR(255) NOT NULL,
    "file_path" VARCHAR(500) NOT NULL,
    "mime_type" VARCHAR(100),
    "file_size" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "crm_contact_documents_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_crm_contact_documents_tenant" ON "crm_contact_documents"("tenant_id");

-- CreateIndex
CREATE INDEX "idx_crm_contact_documents_contact" ON "crm_contact_documents"("contact_id");

-- AddForeignKey
ALTER TABLE "crm_contact_documents" ADD CONSTRAINT "crm_contact_documents_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crm_contact_documents" ADD CONSTRAINT "crm_contact_documents_contact_id_fkey" FOREIGN KEY ("contact_id") REFERENCES "crm_contacts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
