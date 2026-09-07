-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "EmailTemplateCategory" AS ENUM ('transactional', 'marketing', 'lifecycle');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "EmailTriggerKey" AS ENUM (
    'addon_subscribe',
    'addon_renew',
    'addon_extend',
    'addon_admin_extend'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- CreateTable
CREATE TABLE IF NOT EXISTS "email_templates" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "category" "EmailTemplateCategory" NOT NULL DEFAULT 'transactional',
    "trigger_key" "EmailTriggerKey",
    "subject" VARCHAR(500) NOT NULL,
    "preheader" VARCHAR(255),
    "html_body" TEXT NOT NULL,
    "text_body" TEXT,
    "variables" JSONB NOT NULL DEFAULT '[]',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_system" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "email_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "email_automations" (
    "id" UUID NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "trigger_key" "EmailTriggerKey" NOT NULL,
    "template_id" UUID NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "delay_minutes" INTEGER NOT NULL DEFAULT 0,
    "conditions" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "email_automations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "email_delivery_logs" (
    "id" UUID NOT NULL,
    "template_id" UUID,
    "trigger_key" "EmailTriggerKey",
    "tenant_id" UUID,
    "recipient_email" VARCHAR(255) NOT NULL,
    "recipient_name" VARCHAR(255),
    "subject" VARCHAR(500) NOT NULL,
    "status" VARCHAR(30) NOT NULL DEFAULT 'pending',
    "idempotency_key" VARCHAR(255),
    "error_message" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "sent_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "email_delivery_logs_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "email_templates_slug_key" ON "email_templates"("slug");
CREATE UNIQUE INDEX IF NOT EXISTS "email_templates_trigger_key_key" ON "email_templates"("trigger_key");
CREATE UNIQUE INDEX IF NOT EXISTS "email_automations_trigger_key_key" ON "email_automations"("trigger_key");
CREATE UNIQUE INDEX IF NOT EXISTS "email_delivery_logs_idempotency_key_key" ON "email_delivery_logs"("idempotency_key");
CREATE INDEX IF NOT EXISTS "idx_email_delivery_tenant" ON "email_delivery_logs"("tenant_id", "created_at" DESC);
CREATE INDEX IF NOT EXISTS "idx_email_delivery_trigger" ON "email_delivery_logs"("trigger_key", "created_at" DESC);

DO $$ BEGIN
  ALTER TABLE "email_automations"
    ADD CONSTRAINT "email_automations_template_id_fkey"
    FOREIGN KEY ("template_id") REFERENCES "email_templates"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TABLE "email_delivery_logs"
    ADD CONSTRAINT "email_delivery_logs_template_id_fkey"
    FOREIGN KEY ("template_id") REFERENCES "email_templates"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TABLE "email_delivery_logs"
    ADD CONSTRAINT "email_delivery_logs_tenant_id_fkey"
    FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;
