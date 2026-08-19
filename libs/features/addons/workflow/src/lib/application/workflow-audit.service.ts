import { Injectable } from '@nestjs/common';
import { Prisma, PrismaService } from '@saas/database';

export interface RecordWorkflowActionInput {
  tenantId: string;
  requestId: string;
  stepId?: string | null;
  actionType: string;
  actorMembershipId: string;
  actorEmployeeId?: string | null;
  previousStatus: string;
  newStatus: string;
  comment?: string | null;
  reason?: string | null;
  nextAssigneeEmployeeId?: string | null;
  delegationId?: string | null;
  metadata?: Record<string, unknown>;
  idempotencyKey?: string | null;
}

@Injectable()
export class WorkflowAuditService {
  constructor(private readonly prisma: PrismaService) {}

  async recordAction(
    tx: Prisma.TransactionClient,
    input: RecordWorkflowActionInput,
  ) {
    if (input.idempotencyKey) {
      const existing = await tx.workflowAction.findFirst({
        where: {
          requestId: input.requestId,
          idempotencyKey: input.idempotencyKey,
        },
      });

      if (existing) {
        return existing;
      }
    }

    return tx.workflowAction.create({
      data: {
        tenantId: input.tenantId,
        requestId: input.requestId,
        stepId: input.stepId ?? null,
        actionType: input.actionType as never,
        actorMembershipId: input.actorMembershipId,
        actorEmployeeId: input.actorEmployeeId ?? null,
        previousStatus: input.previousStatus as never,
        newStatus: input.newStatus as never,
        comment: input.comment ?? null,
        reason: input.reason ?? null,
        nextAssigneeEmployeeId: input.nextAssigneeEmployeeId ?? null,
        delegationId: input.delegationId ?? null,
        metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
        idempotencyKey: input.idempotencyKey ?? null,
      },
    });
  }

  async listActions(tenantId: string, requestId: string) {
    const rows = await this.prisma.workflowAction.findMany({
      where: { tenantId, requestId },
      orderBy: { createdAt: 'asc' },
      include: {
        actor: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
      },
    });

    return rows.map((row) => ({
      id: row.id,
      actionType: row.actionType,
      actorMembershipId: row.actorMembershipId,
      actorEmployeeId: row.actorEmployeeId,
      actorName: row.actor.user
        ? [row.actor.user.firstName, row.actor.user.lastName]
            .filter(Boolean)
            .join(' ') || row.actor.user.email
        : null,
      previousStatus: row.previousStatus,
      newStatus: row.newStatus,
      comment: row.comment,
      reason: row.reason,
      nextAssigneeEmployeeId: row.nextAssigneeEmployeeId,
      createdAt: row.createdAt.toISOString(),
    }));
  }
}
