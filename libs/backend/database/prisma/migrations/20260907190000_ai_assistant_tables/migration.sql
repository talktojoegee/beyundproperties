-- CreateEnum
CREATE TYPE "ai_message_role" AS ENUM ('user', 'assistant', 'system', 'tool');

-- CreateEnum
CREATE TYPE "ai_action_classification" AS ENUM ('read', 'prepare', 'write', 'sensitive', 'destructive');

-- CreateEnum
CREATE TYPE "ai_confirmation_status" AS ENUM ('pending', 'confirmed', 'rejected', 'expired');

-- CreateEnum
CREATE TYPE "ai_provider_type" AS ENUM ('openai', 'anthropic', 'google');

-- CreateTable
CREATE TABLE "ai_tenant_settings" (
    "tenant_id" UUID NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "provider" "ai_provider_type" NOT NULL DEFAULT 'openai',
    "model" VARCHAR(120) NOT NULL DEFAULT 'gpt-4o-mini',
    "monthly_request_limit" INTEGER NOT NULL DEFAULT 1000,
    "monthly_token_limit" INTEGER NOT NULL DEFAULT 500000,
    "require_confirmation_for_write" BOOLEAN NOT NULL DEFAULT true,
    "require_confirmation_for_sensitive" BOOLEAN NOT NULL DEFAULT true,
    "allow_destructive_actions" BOOLEAN NOT NULL DEFAULT false,
    "allowed_tools" JSONB NOT NULL DEFAULT '[]',
    "retention_days" INTEGER NOT NULL DEFAULT 90,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "ai_tenant_settings_pkey" PRIMARY KEY ("tenant_id")
);

-- CreateTable
CREATE TABLE "ai_conversations" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "membership_id" UUID NOT NULL,
    "title" VARCHAR(255) NOT NULL DEFAULT 'New conversation',
    "model" VARCHAR(120),
    "provider" VARCHAR(60),
    "context_module" VARCHAR(120),
    "context_record_type" VARCHAR(120),
    "context_record_id" UUID,
    "archived_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "ai_conversations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_messages" (
    "id" UUID NOT NULL,
    "conversation_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "role" "ai_message_role" NOT NULL,
    "content" TEXT NOT NULL,
    "model" VARCHAR(120),
    "provider" VARCHAR(60),
    "prompt_tokens" INTEGER,
    "completion_tokens" INTEGER,
    "total_tokens" INTEGER,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_tool_calls" (
    "id" UUID NOT NULL,
    "conversation_id" UUID NOT NULL,
    "message_id" UUID,
    "tenant_id" UUID NOT NULL,
    "tool_name" VARCHAR(120) NOT NULL,
    "classification" "ai_action_classification" NOT NULL DEFAULT 'read',
    "input" JSONB NOT NULL DEFAULT '{}',
    "output" JSONB,
    "authorized" BOOLEAN NOT NULL DEFAULT false,
    "executed" BOOLEAN NOT NULL DEFAULT false,
    "error_message" TEXT,
    "target_record_type" VARCHAR(120),
    "target_record_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_tool_calls_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_action_confirmations" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "membership_id" UUID NOT NULL,
    "tool_call_id" UUID NOT NULL,
    "status" "ai_confirmation_status" NOT NULL DEFAULT 'pending',
    "summary" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "confirmed_at" TIMESTAMPTZ(6),
    "rejected_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_action_confirmations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_usage_records" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "membership_id" UUID NOT NULL,
    "conversation_id" UUID,
    "provider" VARCHAR(60) NOT NULL,
    "model" VARCHAR(120) NOT NULL,
    "request_count" INTEGER NOT NULL DEFAULT 1,
    "prompt_tokens" INTEGER NOT NULL DEFAULT 0,
    "completion_tokens" INTEGER NOT NULL DEFAULT 0,
    "total_tokens" INTEGER NOT NULL DEFAULT 0,
    "tool_executions" INTEGER NOT NULL DEFAULT 0,
    "estimated_cost_usd" DECIMAL(12,6) NOT NULL DEFAULT 0,
    "period_start" TIMESTAMPTZ(6) NOT NULL,
    "period_end" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_usage_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_audit_logs" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "membership_id" UUID NOT NULL,
    "conversation_id" UUID,
    "event_type" VARCHAR(60) NOT NULL,
    "tool_name" VARCHAR(120),
    "action" VARCHAR(120),
    "target_record_type" VARCHAR(120),
    "target_record_id" UUID,
    "authorized" BOOLEAN,
    "confirmation_status" VARCHAR(30),
    "provider" VARCHAR(60),
    "model" VARCHAR(120),
    "prompt_tokens" INTEGER,
    "completion_tokens" INTEGER,
    "success" BOOLEAN NOT NULL DEFAULT true,
    "error_message" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_knowledge_documents" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "category" VARCHAR(120),
    "file_name" VARCHAR(255) NOT NULL,
    "file_path" VARCHAR(500) NOT NULL,
    "mime_type" VARCHAR(120),
    "file_size" INTEGER,
    "status" VARCHAR(30) NOT NULL DEFAULT 'pending',
    "uploaded_by_id" UUID,
    "processed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "ai_knowledge_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_knowledge_chunks" (
    "id" UUID NOT NULL,
    "document_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "chunk_index" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "token_count" INTEGER,
    "embedding" JSONB,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_knowledge_chunks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_ai_conversations_tenant_member" ON "ai_conversations"("tenant_id", "membership_id", "updated_at" DESC);

-- CreateIndex
CREATE INDEX "idx_ai_messages_conversation" ON "ai_messages"("conversation_id", "created_at");

-- CreateIndex
CREATE INDEX "idx_ai_messages_tenant" ON "ai_messages"("tenant_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "idx_ai_tool_calls_tenant" ON "ai_tool_calls"("tenant_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "idx_ai_tool_calls_conversation" ON "ai_tool_calls"("conversation_id");

-- CreateIndex
CREATE UNIQUE INDEX "ai_action_confirmations_tool_call_id_key" ON "ai_action_confirmations"("tool_call_id");

-- CreateIndex
CREATE INDEX "idx_ai_confirmations_tenant_member" ON "ai_action_confirmations"("tenant_id", "membership_id", "status");

-- CreateIndex
CREATE INDEX "idx_ai_usage_tenant_period" ON "ai_usage_records"("tenant_id", "period_start");

-- CreateIndex
CREATE INDEX "idx_ai_usage_member_period" ON "ai_usage_records"("membership_id", "period_start");

-- CreateIndex
CREATE INDEX "idx_ai_audit_logs_tenant" ON "ai_audit_logs"("tenant_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "idx_ai_audit_logs_member" ON "ai_audit_logs"("membership_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "idx_ai_knowledge_docs_tenant" ON "ai_knowledge_documents"("tenant_id", "status");

-- CreateIndex
CREATE INDEX "idx_ai_knowledge_chunks_document" ON "ai_knowledge_chunks"("document_id", "chunk_index");

-- CreateIndex
CREATE INDEX "idx_ai_knowledge_chunks_tenant" ON "ai_knowledge_chunks"("tenant_id");

-- AddForeignKey
ALTER TABLE "ai_tenant_settings" ADD CONSTRAINT "ai_tenant_settings_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_conversations" ADD CONSTRAINT "ai_conversations_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_conversations" ADD CONSTRAINT "ai_conversations_membership_id_fkey" FOREIGN KEY ("membership_id") REFERENCES "tenant_memberships"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_messages" ADD CONSTRAINT "ai_messages_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "ai_conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_tool_calls" ADD CONSTRAINT "ai_tool_calls_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "ai_conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_tool_calls" ADD CONSTRAINT "ai_tool_calls_message_id_fkey" FOREIGN KEY ("message_id") REFERENCES "ai_messages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_action_confirmations" ADD CONSTRAINT "ai_action_confirmations_tool_call_id_fkey" FOREIGN KEY ("tool_call_id") REFERENCES "ai_tool_calls"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_usage_records" ADD CONSTRAINT "ai_usage_records_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_audit_logs" ADD CONSTRAINT "ai_audit_logs_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_audit_logs" ADD CONSTRAINT "ai_audit_logs_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "ai_conversations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_knowledge_documents" ADD CONSTRAINT "ai_knowledge_documents_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_knowledge_chunks" ADD CONSTRAINT "ai_knowledge_chunks_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "ai_knowledge_documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;
