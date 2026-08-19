import { Injectable } from '@nestjs/common';
import { PrismaService, Prisma } from '@saas/database';

@Injectable()
export class AiAuditService {
  constructor(private readonly prisma: PrismaService) {}

  async log(input: {
    tenantId: string;
    membershipId: string;
    conversationId?: string;
    eventType: string;
    toolName?: string;
    action?: string;
    targetRecordType?: string;
    targetRecordId?: string;
    authorized?: boolean;
    confirmationStatus?: string;
    provider?: string;
    model?: string;
    promptTokens?: number;
    completionTokens?: number;
    success?: boolean;
    errorMessage?: string;
    metadata?: Record<string, unknown>;
  }) {
    return this.prisma.aiAuditLog.create({
      data: {
        tenantId: input.tenantId,
        membershipId: input.membershipId,
        conversationId: input.conversationId,
        eventType: input.eventType,
        toolName: input.toolName,
        action: input.action,
        targetRecordType: input.targetRecordType,
        targetRecordId: input.targetRecordId,
        authorized: input.authorized,
        confirmationStatus: input.confirmationStatus,
        provider: input.provider,
        model: input.model,
        promptTokens: input.promptTokens,
        completionTokens: input.completionTokens,
        success: input.success ?? true,
        errorMessage: input.errorMessage,
        metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
      },
    });
  }

  async listForTenant(tenantId: string, limit = 100) {
    const rows = await this.prisma.aiAuditLog.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    const membershipIds = [...new Set(rows.map((row) => row.membershipId))];
    const memberships = await this.prisma.tenantMembership.findMany({
      where: { id: { in: membershipIds } },
      include: { user: { select: { firstName: true, lastName: true, email: true } } },
    });
    const actorByMembership = new Map(
      memberships.map((membership) => [
        membership.id,
        [membership.user.firstName, membership.user.lastName]
          .filter(Boolean)
          .join(' ') || membership.user.email,
      ]),
    );

    return rows.map((row) => ({
      id: row.id,
      eventType: row.eventType,
      toolName: row.toolName,
      action: row.action,
      targetRecordType: row.targetRecordType,
      targetRecordId: row.targetRecordId,
      authorized: row.authorized,
      confirmationStatus: row.confirmationStatus,
      provider: row.provider,
      model: row.model,
      success: row.success,
      errorMessage: row.errorMessage,
      createdAt: row.createdAt.toISOString(),
      actorName: actorByMembership.get(row.membershipId) ?? null,
    }));
  }
}
