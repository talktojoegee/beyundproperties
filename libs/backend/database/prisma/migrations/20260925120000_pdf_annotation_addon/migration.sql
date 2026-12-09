-- PDF Annotation premium addon

CREATE TYPE "PdfAnnotationDocumentStatus" AS ENUM ('active', 'archived');
CREATE TYPE "PdfAnnotationShareRole" AS ENUM ('viewer', 'editor', 'owner');

CREATE TABLE "pdf_annotation_documents" (
  "id" UUID NOT NULL,
  "tenant_id" UUID NOT NULL,
  "title" VARCHAR(300) NOT NULL,
  "description" VARCHAR(1000),
  "file_name" VARCHAR(255) NOT NULL,
  "file_path" VARCHAR(500) NOT NULL,
  "mime_type" VARCHAR(100) NOT NULL DEFAULT 'application/pdf',
  "file_size" INTEGER,
  "page_count" INTEGER,
  "status" "PdfAnnotationDocumentStatus" NOT NULL DEFAULT 'active',
  "owner_membership_id" UUID NOT NULL,
  "annotation_count" INTEGER NOT NULL DEFAULT 0,
  "last_annotated_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  "deleted_at" TIMESTAMPTZ(6),
  CONSTRAINT "pdf_annotation_documents_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "pdf_annotations" (
  "id" UUID NOT NULL,
  "tenant_id" UUID NOT NULL,
  "document_id" UUID NOT NULL,
  "membership_id" UUID NOT NULL,
  "page_number" INTEGER NOT NULL,
  "type" VARCHAR(32) NOT NULL,
  "data" JSONB NOT NULL,
  "search_text" VARCHAR(4000),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "pdf_annotations_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "pdf_annotation_shares" (
  "id" UUID NOT NULL,
  "document_id" UUID NOT NULL,
  "membership_id" UUID NOT NULL,
  "role" "PdfAnnotationShareRole" NOT NULL DEFAULT 'viewer',
  "created_by_membership_id" UUID NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "pdf_annotation_shares_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "pdf_annotation_comments" (
  "id" UUID NOT NULL,
  "tenant_id" UUID NOT NULL,
  "document_id" UUID NOT NULL,
  "annotation_id" UUID,
  "membership_id" UUID NOT NULL,
  "body" VARCHAR(4000) NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  "deleted_at" TIMESTAMPTZ(6),
  CONSTRAINT "pdf_annotation_comments_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "idx_pdf_ann_docs_tenant_status_updated" ON "pdf_annotation_documents"("tenant_id", "status", "updated_at" DESC);
CREATE INDEX "idx_pdf_ann_docs_tenant_owner" ON "pdf_annotation_documents"("tenant_id", "owner_membership_id");
CREATE INDEX "idx_pdf_ann_docs_tenant_deleted" ON "pdf_annotation_documents"("tenant_id", "deleted_at");
CREATE INDEX "idx_pdf_annotations_doc_page" ON "pdf_annotations"("document_id", "page_number");
CREATE INDEX "idx_pdf_annotations_tenant_doc" ON "pdf_annotations"("tenant_id", "document_id");
CREATE INDEX "idx_pdf_annotations_tenant_search" ON "pdf_annotations"("tenant_id", "search_text");
CREATE UNIQUE INDEX "uq_pdf_ann_shares_doc_membership" ON "pdf_annotation_shares"("document_id", "membership_id");
CREATE INDEX "idx_pdf_ann_shares_membership" ON "pdf_annotation_shares"("membership_id");
CREATE INDEX "idx_pdf_ann_comments_doc_created" ON "pdf_annotation_comments"("document_id", "created_at");
CREATE INDEX "idx_pdf_ann_comments_annotation" ON "pdf_annotation_comments"("annotation_id");

ALTER TABLE "pdf_annotation_documents"
  ADD CONSTRAINT "pdf_annotation_documents_tenant_id_fkey"
  FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "pdf_annotation_documents"
  ADD CONSTRAINT "pdf_annotation_documents_owner_membership_id_fkey"
  FOREIGN KEY ("owner_membership_id") REFERENCES "tenant_memberships"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "pdf_annotations"
  ADD CONSTRAINT "pdf_annotations_tenant_id_fkey"
  FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "pdf_annotations"
  ADD CONSTRAINT "pdf_annotations_document_id_fkey"
  FOREIGN KEY ("document_id") REFERENCES "pdf_annotation_documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "pdf_annotations"
  ADD CONSTRAINT "pdf_annotations_membership_id_fkey"
  FOREIGN KEY ("membership_id") REFERENCES "tenant_memberships"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "pdf_annotation_shares"
  ADD CONSTRAINT "pdf_annotation_shares_document_id_fkey"
  FOREIGN KEY ("document_id") REFERENCES "pdf_annotation_documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "pdf_annotation_shares"
  ADD CONSTRAINT "pdf_annotation_shares_membership_id_fkey"
  FOREIGN KEY ("membership_id") REFERENCES "tenant_memberships"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "pdf_annotation_shares"
  ADD CONSTRAINT "pdf_annotation_shares_created_by_membership_id_fkey"
  FOREIGN KEY ("created_by_membership_id") REFERENCES "tenant_memberships"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "pdf_annotation_comments"
  ADD CONSTRAINT "pdf_annotation_comments_tenant_id_fkey"
  FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "pdf_annotation_comments"
  ADD CONSTRAINT "pdf_annotation_comments_document_id_fkey"
  FOREIGN KEY ("document_id") REFERENCES "pdf_annotation_documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "pdf_annotation_comments"
  ADD CONSTRAINT "pdf_annotation_comments_annotation_id_fkey"
  FOREIGN KEY ("annotation_id") REFERENCES "pdf_annotations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "pdf_annotation_comments"
  ADD CONSTRAINT "pdf_annotation_comments_membership_id_fkey"
  FOREIGN KEY ("membership_id") REFERENCES "tenant_memberships"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
