-- Property Agents module: sales agents, assignments, commissions, payouts

CREATE TYPE "PropertyAgentStatus" AS ENUM ('active', 'inactive', 'suspended');
CREATE TYPE "PropertyAgentCommissionCalcMethod" AS ENUM ('flat', 'rate');
CREATE TYPE "PropertyAgentCommissionTrigger" AS ENUM ('payment_received', 'sale_closed');
CREATE TYPE "PropertyAgentAssignmentRole" AS ENUM ('listing_agent', 'selling_agent', 'referral');
CREATE TYPE "PropertyAgentAssignmentStatus" AS ENUM ('active', 'completed', 'cancelled');
CREATE TYPE "PropertyAgentCommissionStatus" AS ENUM ('accrued', 'approved', 'paid', 'void');
CREATE TYPE "PropertyAgentCommissionSourceType" AS ENUM ('crm_payment', 'listing_sale', 'manual');
CREATE TYPE "PropertyAgentPayoutStatus" AS ENUM ('draft', 'paid');
CREATE TYPE "PropertyAgentVisitOutcome" AS ENUM ('interested', 'not_interested', 'follow_up', 'offer_made', 'closed', 'no_show');

CREATE TABLE "property_agents" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "agent_code" VARCHAR(50),
    "first_name" VARCHAR(100) NOT NULL,
    "last_name" VARCHAR(100) NOT NULL,
    "email" VARCHAR(255),
    "phone" VARCHAR(50),
    "job_title" VARCHAR(100),
    "status" "PropertyAgentStatus" NOT NULL DEFAULT 'active',
    "employee_id" UUID,
    "contact_id" UUID,
    "commission_calc_method" "PropertyAgentCommissionCalcMethod" NOT NULL DEFAULT 'rate',
    "commission_value" DECIMAL(12,4) NOT NULL DEFAULT 0,
    "commission_trigger" "PropertyAgentCommissionTrigger" NOT NULL DEFAULT 'payment_received',
    "bank_name" VARCHAR(100),
    "bank_account_name" VARCHAR(255),
    "bank_account_number" VARCHAR(50),
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "property_agents_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "property_agent_territories" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "agent_id" UUID NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "description" TEXT,
    "estate_id" UUID,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "property_agent_territories_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "property_agent_assignments" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "agent_id" UUID NOT NULL,
    "property_id" UUID,
    "listing_id" UUID,
    "lead_id" UUID,
    "role" "PropertyAgentAssignmentRole" NOT NULL DEFAULT 'selling_agent',
    "status" "PropertyAgentAssignmentStatus" NOT NULL DEFAULT 'active',
    "commission_calc_method" "PropertyAgentCommissionCalcMethod",
    "commission_value" DECIMAL(12,4),
    "commission_trigger" "PropertyAgentCommissionTrigger",
    "assigned_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMPTZ(6),
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "property_agent_assignments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "property_agent_payouts" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "agent_id" UUID NOT NULL,
    "reference" VARCHAR(50) NOT NULL,
    "total_amount" DECIMAL(15,2) NOT NULL,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'NGN',
    "status" "PropertyAgentPayoutStatus" NOT NULL DEFAULT 'draft',
    "paid_at" TIMESTAMPTZ(6),
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "property_agent_payouts_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "property_agent_commissions" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "agent_id" UUID NOT NULL,
    "assignment_id" UUID,
    "property_id" UUID,
    "listing_id" UUID,
    "source_type" "PropertyAgentCommissionSourceType" NOT NULL,
    "source_id" UUID,
    "reference" VARCHAR(50) NOT NULL,
    "description" VARCHAR(500),
    "base_amount" DECIMAL(15,2) NOT NULL,
    "calc_method" "PropertyAgentCommissionCalcMethod" NOT NULL,
    "calc_value" DECIMAL(12,4) NOT NULL,
    "commission_amount" DECIMAL(15,2) NOT NULL,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'NGN',
    "status" "PropertyAgentCommissionStatus" NOT NULL DEFAULT 'accrued',
    "payout_id" UUID,
    "accrued_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "approved_at" TIMESTAMPTZ(6),
    "paid_at" TIMESTAMPTZ(6),
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "property_agent_commissions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "property_agent_visits" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "agent_id" UUID NOT NULL,
    "assignment_id" UUID,
    "property_id" UUID,
    "listing_id" UUID,
    "outcome" "PropertyAgentVisitOutcome" NOT NULL,
    "visited_at" TIMESTAMPTZ(6) NOT NULL,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "property_agent_visits_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "uq_property_agents_tenant_code" ON "property_agents"("tenant_id", "agent_code");
CREATE INDEX "idx_property_agents_tenant_status" ON "property_agents"("tenant_id", "status");

CREATE INDEX "idx_property_agent_territories_agent" ON "property_agent_territories"("tenant_id", "agent_id");

CREATE INDEX "idx_property_agent_assignments_agent" ON "property_agent_assignments"("tenant_id", "agent_id");
CREATE INDEX "idx_property_agent_assignments_listing" ON "property_agent_assignments"("tenant_id", "listing_id");
CREATE INDEX "idx_property_agent_assignments_property" ON "property_agent_assignments"("tenant_id", "property_id");

CREATE UNIQUE INDEX "uq_property_agent_payouts_tenant_reference" ON "property_agent_payouts"("tenant_id", "reference");
CREATE INDEX "idx_property_agent_payouts_agent" ON "property_agent_payouts"("tenant_id", "agent_id");

CREATE UNIQUE INDEX "uq_property_agent_commissions_source" ON "property_agent_commissions"("tenant_id", "agent_id", "source_type", "source_id");
CREATE INDEX "idx_property_agent_commissions_agent_status" ON "property_agent_commissions"("tenant_id", "agent_id", "status");
CREATE INDEX "idx_property_agent_commissions_tenant_status" ON "property_agent_commissions"("tenant_id", "status");

CREATE INDEX "idx_property_agent_visits_agent" ON "property_agent_visits"("tenant_id", "agent_id");
CREATE INDEX "idx_property_agent_visits_visited_at" ON "property_agent_visits"("tenant_id", "visited_at");

ALTER TABLE "property_agents" ADD CONSTRAINT "property_agents_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "property_agents" ADD CONSTRAINT "property_agents_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "hr_employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "property_agents" ADD CONSTRAINT "property_agents_contact_id_fkey" FOREIGN KEY ("contact_id") REFERENCES "crm_contacts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "property_agent_territories" ADD CONSTRAINT "property_agent_territories_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "property_agent_territories" ADD CONSTRAINT "property_agent_territories_agent_id_fkey" FOREIGN KEY ("agent_id") REFERENCES "property_agents"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "property_agent_territories" ADD CONSTRAINT "property_agent_territories_estate_id_fkey" FOREIGN KEY ("estate_id") REFERENCES "property_estates"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "property_agent_assignments" ADD CONSTRAINT "property_agent_assignments_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "property_agent_assignments" ADD CONSTRAINT "property_agent_assignments_agent_id_fkey" FOREIGN KEY ("agent_id") REFERENCES "property_agents"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "property_agent_assignments" ADD CONSTRAINT "property_agent_assignments_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "property_agent_assignments" ADD CONSTRAINT "property_agent_assignments_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "property_listings"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "property_agent_assignments" ADD CONSTRAINT "property_agent_assignments_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "crm_leads"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "property_agent_payouts" ADD CONSTRAINT "property_agent_payouts_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "property_agent_payouts" ADD CONSTRAINT "property_agent_payouts_agent_id_fkey" FOREIGN KEY ("agent_id") REFERENCES "property_agents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "property_agent_commissions" ADD CONSTRAINT "property_agent_commissions_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "property_agent_commissions" ADD CONSTRAINT "property_agent_commissions_agent_id_fkey" FOREIGN KEY ("agent_id") REFERENCES "property_agents"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "property_agent_commissions" ADD CONSTRAINT "property_agent_commissions_assignment_id_fkey" FOREIGN KEY ("assignment_id") REFERENCES "property_agent_assignments"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "property_agent_commissions" ADD CONSTRAINT "property_agent_commissions_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "property_agent_commissions" ADD CONSTRAINT "property_agent_commissions_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "property_listings"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "property_agent_commissions" ADD CONSTRAINT "property_agent_commissions_payout_id_fkey" FOREIGN KEY ("payout_id") REFERENCES "property_agent_payouts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "property_agent_visits" ADD CONSTRAINT "property_agent_visits_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "property_agent_visits" ADD CONSTRAINT "property_agent_visits_agent_id_fkey" FOREIGN KEY ("agent_id") REFERENCES "property_agents"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "property_agent_visits" ADD CONSTRAINT "property_agent_visits_assignment_id_fkey" FOREIGN KEY ("assignment_id") REFERENCES "property_agent_assignments"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "property_agent_visits" ADD CONSTRAINT "property_agent_visits_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "property_agent_visits" ADD CONSTRAINT "property_agent_visits_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "property_listings"("id") ON DELETE SET NULL ON UPDATE CASCADE;
