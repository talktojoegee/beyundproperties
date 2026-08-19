-- CreateEnum
CREATE TYPE "PropertyOwnershipRequestStatus" AS ENUM ('pending', 'approved', 'rejected', 'cancelled');

-- CreateEnum
CREATE TYPE "PropertyOwnershipRequestType" AS ENUM ('allocation', 'deallocation', 'update', 'transfer');

-- AlterTable
ALTER TABLE "property_ownership_events"
ADD COLUMN "actor_user_id" UUID,
ADD COLUMN "request_id" UUID;

-- AlterTable
ALTER TABLE "property_ownership_documents"
ADD COLUMN "request_id" UUID;

-- CreateTable
CREATE TABLE "property_ownership_requests" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "property_id" UUID NOT NULL,
    "request_type" "PropertyOwnershipRequestType" NOT NULL,
    "status" "PropertyOwnershipRequestStatus" NOT NULL DEFAULT 'pending',
    "requested_by_user_id" UUID NOT NULL,
    "reviewed_by_user_id" UUID,
    "reviewed_at" TIMESTAMPTZ(6),
    "rejection_reason" TEXT,
    "payload" JSONB NOT NULL DEFAULT '{}',
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "property_ownership_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "property_ownership_audit_logs" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "property_id" UUID,
    "owner_id" UUID,
    "request_id" UUID,
    "event_id" UUID,
    "actor_user_id" UUID,
    "action" VARCHAR(80) NOT NULL,
    "summary" TEXT NOT NULL,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "property_ownership_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_property_ownership_events_request" ON "property_ownership_events"("request_id");

-- CreateIndex
CREATE INDEX "idx_property_ownership_documents_request" ON "property_ownership_documents"("request_id");

-- CreateIndex
CREATE INDEX "idx_property_ownership_documents_owner" ON "property_ownership_documents"("owner_id");

-- CreateIndex
CREATE INDEX "idx_property_ownership_requests_tenant_status" ON "property_ownership_requests"("tenant_id", "status");

-- CreateIndex
CREATE INDEX "idx_property_ownership_requests_property" ON "property_ownership_requests"("property_id");

-- CreateIndex
CREATE INDEX "idx_property_ownership_requests_requester" ON "property_ownership_requests"("requested_by_user_id");

-- CreateIndex
CREATE INDEX "idx_property_ownership_audit_logs_tenant" ON "property_ownership_audit_logs"("tenant_id");

-- CreateIndex
CREATE INDEX "idx_property_ownership_audit_logs_property" ON "property_ownership_audit_logs"("property_id");

-- CreateIndex
CREATE INDEX "idx_property_ownership_audit_logs_request" ON "property_ownership_audit_logs"("request_id");

-- CreateIndex
CREATE INDEX "idx_property_ownership_audit_logs_owner" ON "property_ownership_audit_logs"("owner_id");

-- AddForeignKey
ALTER TABLE "property_ownership_events" ADD CONSTRAINT "property_ownership_events_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_ownership_events" ADD CONSTRAINT "property_ownership_events_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "property_ownership_requests"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_ownership_documents" ADD CONSTRAINT "property_ownership_documents_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "property_ownership_requests"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_ownership_requests" ADD CONSTRAINT "property_ownership_requests_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_ownership_requests" ADD CONSTRAINT "property_ownership_requests_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_ownership_requests" ADD CONSTRAINT "property_ownership_requests_requested_by_user_id_fkey" FOREIGN KEY ("requested_by_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_ownership_requests" ADD CONSTRAINT "property_ownership_requests_reviewed_by_user_id_fkey" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_ownership_audit_logs" ADD CONSTRAINT "property_ownership_audit_logs_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_ownership_audit_logs" ADD CONSTRAINT "property_ownership_audit_logs_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_ownership_audit_logs" ADD CONSTRAINT "property_ownership_audit_logs_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "owners"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_ownership_audit_logs" ADD CONSTRAINT "property_ownership_audit_logs_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "property_ownership_requests"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_ownership_audit_logs" ADD CONSTRAINT "property_ownership_audit_logs_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
