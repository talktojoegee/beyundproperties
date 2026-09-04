-- Support tickets for tenant ↔ platform helpdesk

CREATE TYPE "support_ticket_status" AS ENUM (
  'open',
  'awaiting_customer',
  'awaiting_support',
  'resolved',
  'closed'
);

CREATE TYPE "support_ticket_priority" AS ENUM (
  'low',
  'normal',
  'high',
  'urgent'
);

CREATE TYPE "support_ticket_category" AS ENUM (
  'billing',
  'technical',
  'account',
  'creative_studio',
  'addon',
  'other'
);

CREATE TABLE "support_tickets" (
  "id" UUID NOT NULL,
  "reference" VARCHAR(24) NOT NULL,
  "tenant_id" UUID NOT NULL,
  "created_by_membership_id" UUID NOT NULL,
  "assigned_admin_user_id" UUID,
  "subject" VARCHAR(200) NOT NULL,
  "category" "support_ticket_category" NOT NULL DEFAULT 'other',
  "priority" "support_ticket_priority" NOT NULL DEFAULT 'normal',
  "status" "support_ticket_status" NOT NULL DEFAULT 'open',
  "last_message_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "resolved_at" TIMESTAMPTZ(6),
  "closed_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "support_tickets_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "support_tickets_reference_key" ON "support_tickets"("reference");
CREATE INDEX "idx_support_tickets_tenant_status" ON "support_tickets"("tenant_id", "status", "updated_at");
CREATE INDEX "idx_support_tickets_queue" ON "support_tickets"("status", "priority", "last_message_at");
CREATE INDEX "idx_support_tickets_assignee" ON "support_tickets"("assigned_admin_user_id");

ALTER TABLE "support_tickets"
  ADD CONSTRAINT "support_tickets_tenant_id_fkey"
  FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "support_tickets"
  ADD CONSTRAINT "support_tickets_created_by_membership_id_fkey"
  FOREIGN KEY ("created_by_membership_id") REFERENCES "tenant_memberships"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "support_tickets"
  ADD CONSTRAINT "support_tickets_assigned_admin_user_id_fkey"
  FOREIGN KEY ("assigned_admin_user_id") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "support_ticket_messages" (
  "id" UUID NOT NULL,
  "ticket_id" UUID NOT NULL,
  "body" TEXT NOT NULL,
  "is_internal_note" BOOLEAN NOT NULL DEFAULT false,
  "author_membership_id" UUID,
  "author_admin_user_id" UUID,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "support_ticket_messages_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "idx_support_ticket_messages_ticket" ON "support_ticket_messages"("ticket_id", "created_at");

ALTER TABLE "support_ticket_messages"
  ADD CONSTRAINT "support_ticket_messages_ticket_id_fkey"
  FOREIGN KEY ("ticket_id") REFERENCES "support_tickets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "support_ticket_messages"
  ADD CONSTRAINT "support_ticket_messages_author_membership_id_fkey"
  FOREIGN KEY ("author_membership_id") REFERENCES "tenant_memberships"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "support_ticket_messages"
  ADD CONSTRAINT "support_ticket_messages_author_admin_user_id_fkey"
  FOREIGN KEY ("author_admin_user_id") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
