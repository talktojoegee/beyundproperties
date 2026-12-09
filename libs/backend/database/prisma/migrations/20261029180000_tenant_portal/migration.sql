-- Tenant portal credentials and lease renewal requests

CREATE TYPE "LeaseRenewalRequestStatus" AS ENUM ('pending', 'approved', 'declined', 'cancelled');

CREATE TABLE "resident_portal_access" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "resident_id" UUID NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "last_login_at" TIMESTAMPTZ(6),
    "invited_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "resident_portal_access_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "resident_portal_access_resident_id_key" ON "resident_portal_access"("resident_id");
CREATE INDEX "idx_resident_portal_access_tenant" ON "resident_portal_access"("tenant_id");

ALTER TABLE "resident_portal_access"
    ADD CONSTRAINT "resident_portal_access_tenant_id_fkey"
    FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "resident_portal_access"
    ADD CONSTRAINT "resident_portal_access_resident_id_fkey"
    FOREIGN KEY ("resident_id") REFERENCES "residents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "lease_renewal_requests" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "lease_id" UUID NOT NULL,
    "resident_id" UUID NOT NULL,
    "requested_term_months" INTEGER NOT NULL,
    "message" TEXT,
    "status" "LeaseRenewalRequestStatus" NOT NULL DEFAULT 'pending',
    "review_note" TEXT,
    "reviewed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "lease_renewal_requests_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "idx_lease_renewal_requests_tenant" ON "lease_renewal_requests"("tenant_id");
CREATE INDEX "idx_lease_renewal_requests_lease" ON "lease_renewal_requests"("lease_id");
CREATE INDEX "idx_lease_renewal_requests_resident" ON "lease_renewal_requests"("resident_id");

ALTER TABLE "lease_renewal_requests"
    ADD CONSTRAINT "lease_renewal_requests_tenant_id_fkey"
    FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "lease_renewal_requests"
    ADD CONSTRAINT "lease_renewal_requests_lease_id_fkey"
    FOREIGN KEY ("lease_id") REFERENCES "leases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "lease_renewal_requests"
    ADD CONSTRAINT "lease_renewal_requests_resident_id_fkey"
    FOREIGN KEY ("resident_id") REFERENCES "residents"("id") ON DELETE CASCADE ON UPDATE CASCADE;
