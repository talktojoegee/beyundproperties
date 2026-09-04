-- AlterEnum
ALTER TYPE "CreatorAuditAction" ADD VALUE IF NOT EXISTS 'agent_confirmation_required';
ALTER TYPE "CreatorAuditAction" ADD VALUE IF NOT EXISTS 'agent_tool_executed';
