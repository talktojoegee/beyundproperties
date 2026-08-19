-- CreateTable
CREATE TABLE "property_ownership_documents" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "event_id" UUID,
    "property_id" UUID NOT NULL,
    "owner_id" UUID,
    "document_type" VARCHAR(120) NOT NULL,
    "file_name" VARCHAR(255) NOT NULL,
    "file_path" VARCHAR(500) NOT NULL,
    "mime_type" VARCHAR(100),
    "file_size" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "property_ownership_documents_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_property_ownership_documents_tenant" ON "property_ownership_documents"("tenant_id");

-- CreateIndex
CREATE INDEX "idx_property_ownership_documents_property" ON "property_ownership_documents"("property_id");

-- CreateIndex
CREATE INDEX "idx_property_ownership_documents_event" ON "property_ownership_documents"("event_id");

-- AddForeignKey
ALTER TABLE "property_ownership_documents" ADD CONSTRAINT "property_ownership_documents_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_ownership_documents" ADD CONSTRAINT "property_ownership_documents_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "property_ownership_events"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_ownership_documents" ADD CONSTRAINT "property_ownership_documents_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_ownership_documents" ADD CONSTRAINT "property_ownership_documents_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "owners"("id") ON DELETE SET NULL ON UPDATE CASCADE;
