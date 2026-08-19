-- AlterTable
ALTER TABLE "hr_employees"
ADD COLUMN "supervisor_employee_id" UUID;

-- CreateEnum
CREATE TYPE "WorkflowRequestStatus" AS ENUM (
  'draft',
  'submitted',
  'pending_approval',
  'returned',
  'rejected',
  'approved',
  'finally_approved',
  'cancelled',
  'expired',
  'on_hold',
  'processing',
  'completed'
);

CREATE TYPE "WorkflowActionType" AS ENUM (
  'submit',
  'approve',
  'reject',
  'return',
  'request_clarification',
  'delegate',
  'reassign',
  'cancel',
  'final_approve',
  'resubmit'
);

CREATE TYPE "WorkflowStepStatus" AS ENUM (
  'pending',
  'active',
  'completed',
  'skipped',
  'rejected',
  'returned',
  'delegated'
);

CREATE TYPE "WorkflowRoutingMode" AS ENUM ('dynamic', 'configured', 'conditional');

CREATE TYPE "WorkflowFinancialStatus" AS ENUM (
  'not_required',
  'pending_accounting',
  'processing',
  'recorded',
  'failed'
);

-- CreateTable
CREATE TABLE "workflow_types" (
  "id" UUID NOT NULL,
  "tenant_id" UUID NOT NULL,
  "code" VARCHAR(80) NOT NULL,
  "name" VARCHAR(255) NOT NULL,
  "description" TEXT,
  "category" VARCHAR(100),
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "routing_mode" "WorkflowRoutingMode" NOT NULL DEFAULT 'dynamic',
  "reference_prefix" VARCHAR(20) NOT NULL,
  "requires_financial_processing" BOOLEAN NOT NULL DEFAULT false,
  "requires_accounting_addon" BOOLEAN NOT NULL DEFAULT false,
  "rules" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,

  CONSTRAINT "workflow_types_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "workflow_requests" (
  "id" UUID NOT NULL,
  "tenant_id" UUID NOT NULL,
  "workflow_type_id" UUID NOT NULL,
  "reference_number" VARCHAR(50) NOT NULL,
  "version" INTEGER NOT NULL DEFAULT 1,
  "status" "WorkflowRequestStatus" NOT NULL DEFAULT 'draft',
  "title" VARCHAR(255) NOT NULL,
  "description" TEXT,
  "payload" JSONB NOT NULL DEFAULT '{}',
  "amount" DECIMAL(15,2),
  "currency" VARCHAR(3) NOT NULL DEFAULT 'NGN',
  "department_id" UUID,
  "requester_membership_id" UUID NOT NULL,
  "requester_employee_id" UUID,
  "current_step_id" UUID,
  "current_assignee_employee_id" UUID,
  "requires_financial_processing" BOOLEAN NOT NULL DEFAULT false,
  "financial_status" "WorkflowFinancialStatus" NOT NULL DEFAULT 'not_required',
  "lock_version" INTEGER NOT NULL DEFAULT 0,
  "submitted_at" TIMESTAMPTZ(6),
  "finally_approved_at" TIMESTAMPTZ(6),
  "completed_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,

  CONSTRAINT "workflow_requests_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "workflow_steps" (
  "id" UUID NOT NULL,
  "request_id" UUID NOT NULL,
  "step_order" INTEGER NOT NULL,
  "status" "WorkflowStepStatus" NOT NULL DEFAULT 'pending',
  "assignee_employee_id" UUID NOT NULL,
  "assigned_by_action_id" UUID,
  "due_at" TIMESTAMPTZ(6),
  "completed_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "workflow_steps_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "workflow_actions" (
  "id" UUID NOT NULL,
  "tenant_id" UUID NOT NULL,
  "request_id" UUID NOT NULL,
  "step_id" UUID,
  "action_type" "WorkflowActionType" NOT NULL,
  "actor_membership_id" UUID NOT NULL,
  "actor_employee_id" UUID,
  "previous_status" "WorkflowRequestStatus" NOT NULL,
  "new_status" "WorkflowRequestStatus" NOT NULL,
  "comment" TEXT,
  "reason" TEXT,
  "next_assignee_employee_id" UUID,
  "delegation_id" UUID,
  "metadata" JSONB NOT NULL DEFAULT '{}',
  "ip_address" VARCHAR(45),
  "idempotency_key" VARCHAR(100),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "workflow_actions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "workflow_attachments" (
  "id" UUID NOT NULL,
  "request_id" UUID NOT NULL,
  "file_name" VARCHAR(255) NOT NULL,
  "file_path" VARCHAR(500) NOT NULL,
  "mime_type" VARCHAR(100),
  "file_size" INTEGER,
  "media_file_id" UUID,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "workflow_attachments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "workflow_delegations" (
  "id" UUID NOT NULL,
  "tenant_id" UUID NOT NULL,
  "delegator_employee_id" UUID NOT NULL,
  "delegate_employee_id" UUID NOT NULL,
  "workflow_type_id" UUID,
  "department_id" UUID,
  "reason" TEXT,
  "starts_at" TIMESTAMPTZ(6) NOT NULL,
  "ends_at" TIMESTAMPTZ(6) NOT NULL,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,

  CONSTRAINT "workflow_delegations_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "workflow_authorization_limits" (
  "id" UUID NOT NULL,
  "tenant_id" UUID NOT NULL,
  "workflow_type_id" UUID,
  "employee_id" UUID,
  "role_slug" VARCHAR(100),
  "designation" VARCHAR(255),
  "department_id" UUID,
  "currency" VARCHAR(3) NOT NULL DEFAULT 'NGN',
  "min_amount" DECIMAL(15,2),
  "max_amount" DECIMAL(15,2),
  "is_unlimited" BOOLEAN NOT NULL DEFAULT false,
  "effective_from" DATE,
  "effective_to" DATE,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,

  CONSTRAINT "workflow_authorization_limits_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "workflow_financial_links" (
  "id" UUID NOT NULL,
  "request_id" UUID NOT NULL,
  "journal_entry_id" UUID,
  "external_reference" VARCHAR(100),
  "metadata" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "workflow_financial_links_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "workflow_sequences" (
  "id" UUID NOT NULL,
  "tenant_id" UUID NOT NULL,
  "workflow_type_id" UUID NOT NULL,
  "year" INTEGER NOT NULL,
  "last_number" INTEGER NOT NULL DEFAULT 0,

  CONSTRAINT "workflow_sequences_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "uq_workflow_types_tenant_code" ON "workflow_types"("tenant_id", "code");
CREATE INDEX "idx_workflow_types_tenant_active" ON "workflow_types"("tenant_id", "is_active");

CREATE UNIQUE INDEX "uq_workflow_requests_tenant_reference" ON "workflow_requests"("tenant_id", "reference_number");
CREATE UNIQUE INDEX "workflow_requests_current_step_id_key" ON "workflow_requests"("current_step_id");
CREATE INDEX "idx_workflow_requests_tenant_status" ON "workflow_requests"("tenant_id", "status");
CREATE INDEX "idx_workflow_requests_tenant_type_created" ON "workflow_requests"("tenant_id", "workflow_type_id", "created_at");
CREATE INDEX "idx_workflow_requests_requester" ON "workflow_requests"("tenant_id", "requester_employee_id");
CREATE INDEX "idx_workflow_requests_current_assignee" ON "workflow_requests"("tenant_id", "current_assignee_employee_id", "status");

CREATE INDEX "idx_workflow_steps_request_order" ON "workflow_steps"("request_id", "step_order");
CREATE INDEX "idx_workflow_steps_assignee_status" ON "workflow_steps"("assignee_employee_id", "status");

CREATE UNIQUE INDEX "uq_workflow_actions_request_idempotency" ON "workflow_actions"("request_id", "idempotency_key");
CREATE INDEX "idx_workflow_actions_request_created" ON "workflow_actions"("request_id", "created_at");
CREATE INDEX "idx_workflow_actions_tenant_created" ON "workflow_actions"("tenant_id", "created_at");

CREATE INDEX "idx_workflow_attachments_request" ON "workflow_attachments"("request_id");

CREATE INDEX "idx_workflow_delegations_tenant_active" ON "workflow_delegations"("tenant_id", "is_active");
CREATE INDEX "idx_workflow_delegations_delegator_dates" ON "workflow_delegations"("delegator_employee_id", "starts_at", "ends_at");
CREATE INDEX "idx_workflow_delegations_delegate_dates" ON "workflow_delegations"("delegate_employee_id", "starts_at", "ends_at");

CREATE INDEX "idx_workflow_auth_limits_tenant_active" ON "workflow_authorization_limits"("tenant_id", "is_active");
CREATE INDEX "idx_workflow_auth_limits_type" ON "workflow_authorization_limits"("tenant_id", "workflow_type_id");

CREATE INDEX "idx_workflow_financial_links_request" ON "workflow_financial_links"("request_id");

CREATE UNIQUE INDEX "uq_workflow_sequences_tenant_type_year" ON "workflow_sequences"("tenant_id", "workflow_type_id", "year");

CREATE INDEX "idx_hr_employees_supervisor" ON "hr_employees"("supervisor_employee_id");

-- AddForeignKey
ALTER TABLE "hr_employees"
ADD CONSTRAINT "hr_employees_supervisor_employee_id_fkey"
FOREIGN KEY ("supervisor_employee_id") REFERENCES "hr_employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "workflow_types"
ADD CONSTRAINT "workflow_types_tenant_id_fkey"
FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "workflow_requests"
ADD CONSTRAINT "workflow_requests_tenant_id_fkey"
FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE,
ADD CONSTRAINT "workflow_requests_workflow_type_id_fkey"
FOREIGN KEY ("workflow_type_id") REFERENCES "workflow_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
ADD CONSTRAINT "workflow_requests_department_id_fkey"
FOREIGN KEY ("department_id") REFERENCES "hr_departments"("id") ON DELETE SET NULL ON UPDATE CASCADE,
ADD CONSTRAINT "workflow_requests_requester_membership_id_fkey"
FOREIGN KEY ("requester_membership_id") REFERENCES "tenant_memberships"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
ADD CONSTRAINT "workflow_requests_requester_employee_id_fkey"
FOREIGN KEY ("requester_employee_id") REFERENCES "hr_employees"("id") ON DELETE SET NULL ON UPDATE CASCADE,
ADD CONSTRAINT "workflow_requests_current_step_id_fkey"
FOREIGN KEY ("current_step_id") REFERENCES "workflow_steps"("id") ON DELETE SET NULL ON UPDATE CASCADE,
ADD CONSTRAINT "workflow_requests_current_assignee_employee_id_fkey"
FOREIGN KEY ("current_assignee_employee_id") REFERENCES "hr_employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "workflow_steps"
ADD CONSTRAINT "workflow_steps_request_id_fkey"
FOREIGN KEY ("request_id") REFERENCES "workflow_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE,
ADD CONSTRAINT "workflow_steps_assignee_employee_id_fkey"
FOREIGN KEY ("assignee_employee_id") REFERENCES "hr_employees"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "workflow_actions"
ADD CONSTRAINT "workflow_actions_request_id_fkey"
FOREIGN KEY ("request_id") REFERENCES "workflow_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE,
ADD CONSTRAINT "workflow_actions_step_id_fkey"
FOREIGN KEY ("step_id") REFERENCES "workflow_steps"("id") ON DELETE SET NULL ON UPDATE CASCADE,
ADD CONSTRAINT "workflow_actions_actor_membership_id_fkey"
FOREIGN KEY ("actor_membership_id") REFERENCES "tenant_memberships"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "workflow_attachments"
ADD CONSTRAINT "workflow_attachments_request_id_fkey"
FOREIGN KEY ("request_id") REFERENCES "workflow_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "workflow_delegations"
ADD CONSTRAINT "workflow_delegations_tenant_id_fkey"
FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE,
ADD CONSTRAINT "workflow_delegations_delegator_employee_id_fkey"
FOREIGN KEY ("delegator_employee_id") REFERENCES "hr_employees"("id") ON DELETE CASCADE ON UPDATE CASCADE,
ADD CONSTRAINT "workflow_delegations_delegate_employee_id_fkey"
FOREIGN KEY ("delegate_employee_id") REFERENCES "hr_employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "workflow_authorization_limits"
ADD CONSTRAINT "workflow_authorization_limits_tenant_id_fkey"
FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE,
ADD CONSTRAINT "workflow_authorization_limits_workflow_type_id_fkey"
FOREIGN KEY ("workflow_type_id") REFERENCES "workflow_types"("id") ON DELETE CASCADE ON UPDATE CASCADE,
ADD CONSTRAINT "workflow_authorization_limits_employee_id_fkey"
FOREIGN KEY ("employee_id") REFERENCES "hr_employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "workflow_financial_links"
ADD CONSTRAINT "workflow_financial_links_request_id_fkey"
FOREIGN KEY ("request_id") REFERENCES "workflow_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE,
ADD CONSTRAINT "workflow_financial_links_journal_entry_id_fkey"
FOREIGN KEY ("journal_entry_id") REFERENCES "accounting_journal_entries"("id") ON DELETE SET NULL ON UPDATE CASCADE;
