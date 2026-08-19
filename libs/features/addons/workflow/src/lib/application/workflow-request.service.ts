import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@saas/database';
import {
  CreateWorkflowRequestInput,
  ListWorkflowRequestsInput,
  UpdateWorkflowRequestInput,
} from '@saas/validation';
import { canEditWorkflowRequest } from '../domain/workflow-transitions';
import { parseWorkflowRules } from '../domain/workflow-rules';
import { WorkflowDefaultsService } from './workflow-defaults.service';
import { WorkflowNumberingService } from './workflow-numbering.service';

@Injectable()
export class WorkflowRequestService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly defaults: WorkflowDefaultsService,
    private readonly numbering: WorkflowNumberingService,
  ) {}

  async getOverview(tenantId: string, userId: string) {
    const employee = await this.findEmployeeForUser(tenantId, userId);

    const [pendingApprovalsCount, myRequestsCount, draftCount, finallyApprovedCount, rejectedCount] =
      await Promise.all([
        employee
          ? this.prisma.workflowRequest.count({
              where: {
                tenantId,
                status: 'pending_approval',
                currentAssigneeEmployeeId: employee.id,
              },
            })
          : Promise.resolve(0),
        employee
          ? this.prisma.workflowRequest.count({
              where: {
                tenantId,
                requesterEmployeeId: employee.id,
              },
            })
          : Promise.resolve(0),
        employee
          ? this.prisma.workflowRequest.count({
              where: {
                tenantId,
                requesterEmployeeId: employee.id,
                status: 'draft',
              },
            })
          : Promise.resolve(0),
        this.prisma.workflowRequest.count({
          where: { tenantId, status: 'finally_approved' },
        }),
        this.prisma.workflowRequest.count({
          where: { tenantId, status: 'rejected' },
        }),
      ]);

    return {
      pendingApprovalsCount,
      myRequestsCount,
      draftCount,
      finallyApprovedCount,
      rejectedCount,
    };
  }

  async listRequests(
    tenantId: string,
    query: ListWorkflowRequestsInput,
    userId: string,
    canViewAll: boolean,
  ) {
    const where: {
      tenantId: string;
      status?: string;
      workflowTypeId?: string;
      requesterEmployeeId?: string;
      currentAssigneeEmployeeId?: string;
      id?: { in: string[] };
    } = { tenantId };

    if (query.status) {
      where.status = query.status;
    }

    if (query.workflowTypeId) {
      where.workflowTypeId = query.workflowTypeId;
    }

    if (query.mine) {
      const employee = await this.findEmployeeForUser(tenantId, userId);
      if (!employee) {
        return this.emptyPage(query.page, query.limit);
      }
      where.requesterEmployeeId = employee.id;
    }

    if (query.pendingApprovals) {
      const employee = await this.findEmployeeForUser(tenantId, userId);
      if (!employee) {
        return this.emptyPage(query.page, query.limit);
      }
      where.status = 'pending_approval';
      where.currentAssigneeEmployeeId = employee.id;
    }

    if (query.actionedByMe) {
      const employee = await this.findEmployeeForUser(tenantId, userId);
      if (!employee) {
        return this.emptyPage(query.page, query.limit);
      }

      const actioned = await this.prisma.workflowAction.findMany({
        where: {
          tenantId,
          actorEmployeeId: employee.id,
          actionType: {
            notIn: ['submit', 'resubmit'],
          },
        },
        select: { requestId: true },
        distinct: ['requestId'],
      });

      const requestIds = actioned.map((row) => row.requestId);
      if (requestIds.length === 0) {
        return this.emptyPage(query.page, query.limit);
      }

      where.id = { in: requestIds };
    }

    if (!canViewAll && !query.mine && !query.pendingApprovals && !query.actionedByMe) {
      const employee = await this.findEmployeeForUser(tenantId, userId);
      if (!employee) {
        return this.emptyPage(query.page, query.limit);
      }
      where.requesterEmployeeId = employee.id;
    }

    const [total, rows] = await Promise.all([
      this.prisma.workflowRequest.count({ where: where as never }),
      this.prisma.workflowRequest.findMany({
        where: where as never,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
        include: this.summaryInclude(),
      }),
    ]);

    return {
      data: rows.map((row) => this.toSummaryDto(row)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async createRequest(
    tenantId: string,
    userId: string,
    input: CreateWorkflowRequestInput,
  ) {
    await this.defaults.ensureWorkflowTypes(tenantId);
    const membership = await this.requireMembership(tenantId, userId);
    const employee = await this.findEmployeeForUser(tenantId, userId);

    const workflowType = await this.prisma.workflowType.findFirst({
      where: { id: input.workflowTypeId, tenantId, isActive: true },
    });

    if (!workflowType) {
      throw new NotFoundException('Workflow type not found');
    }

    const rules = parseWorkflowRules(workflowType.rules);
    if (
      input.firstAssigneeEmployeeId &&
      !rules.requesterCanChooseFirstApprover
    ) {
      throw new BadRequestException(
        'This workflow type does not allow choosing the first approver',
      );
    }

    if (input.firstAssigneeEmployeeId) {
      await this.requireEmployee(tenantId, input.firstAssigneeEmployeeId);
    }

    const requestId = (await this.prisma.$transaction(async (tx) => {
      const referenceNumber = await this.numbering.generateReference(
        tx,
        tenantId,
        workflowType.id,
        workflowType.referencePrefix,
      );

      const created = await tx.workflowRequest.create({
        data: {
          tenantId,
          workflowTypeId: workflowType.id,
          referenceNumber,
          status: 'draft',
          title: input.title.trim(),
          description: input.description ?? null,
          payload: (input.payload ?? {}) as never,
          amount: input.amount ?? null,
          currency: input.currency ?? 'NGN',
          departmentId: input.departmentId ?? employee?.departmentId ?? null,
          requesterMembershipId: membership.id,
          requesterEmployeeId: employee?.id ?? null,
          requiresFinancialProcessing: workflowType.requiresFinancialProcessing,
          financialStatus: workflowType.requiresFinancialProcessing
            ? 'pending_accounting'
            : 'not_required',
        },
        select: { id: true },
      });

      return created.id;
    })) as string;

    return this.getRequest(tenantId, requestId);
  }

  async updateRequest(
    tenantId: string,
    id: string,
    userId: string,
    input: UpdateWorkflowRequestInput,
  ) {
    const existing = await this.requireRequest(tenantId, id);
    await this.assertRequesterOrManage(existing, userId, tenantId);

    if (!canEditWorkflowRequest(existing.status)) {
      throw new BadRequestException(
        'Only draft or returned requests can be edited',
      );
    }

    const updated = await this.prisma.workflowRequest.update({
      where: { id },
      data: {
        ...(input.title !== undefined ? { title: input.title.trim() } : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        ...(input.payload !== undefined
          ? { payload: input.payload as never }
          : {}),
        ...(input.amount !== undefined ? { amount: input.amount } : {}),
        ...(input.currency !== undefined ? { currency: input.currency } : {}),
        ...(input.departmentId !== undefined
          ? { departmentId: input.departmentId }
          : {}),
      },
      include: this.detailInclude(),
    });

    return this.toDetailDto(updated);
  }

  async getRequest(tenantId: string, id: string) {
    const row = await this.prisma.workflowRequest.findFirst({
      where: { id, tenantId },
      include: this.detailInclude(),
    });

    if (!row) {
      throw new NotFoundException('Workflow request not found');
    }

    return this.toDetailDto(row);
  }

  async getChain(tenantId: string, id: string) {
    const request = await this.requireRequest(tenantId, id);
    const steps = await this.prisma.workflowStep.findMany({
      where: { requestId: request.id },
      orderBy: { stepOrder: 'asc' },
      include: {
        assignee: {
          select: { firstName: true, lastName: true },
        },
      },
    });

    return steps.map((step) => ({
      id: step.id,
      stepOrder: step.stepOrder,
      status: step.status,
      assigneeEmployeeId: step.assigneeEmployeeId,
      assigneeName:
        `${step.assignee.firstName} ${step.assignee.lastName}`.trim(),
      dueAt: step.dueAt?.toISOString() ?? null,
      completedAt: step.completedAt?.toISOString() ?? null,
      createdAt: step.createdAt.toISOString(),
    }));
  }

  async requireRequest(tenantId: string, id: string) {
    const row = await this.prisma.workflowRequest.findFirst({
      where: { id, tenantId },
      include: {
        workflowType: true,
      },
    });

    if (!row) {
      throw new NotFoundException('Workflow request not found');
    }

    return row;
  }

  async requireMembership(tenantId: string, userId: string) {
    const membership = await this.prisma.tenantMembership.findFirst({
      where: { tenantId, userId, deletedAt: null, status: 'active' },
    });

    if (!membership) {
      throw new BadRequestException('Active tenant membership is required');
    }

    return membership;
  }

  async findEmployeeForUser(tenantId: string, userId: string) {
    return this.prisma.hrEmployee.findFirst({
      where: { tenantId, userId, deletedAt: null },
      select: { id: true, departmentId: true },
    });
  }

  async requireEmployee(tenantId: string, employeeId: string) {
    const employee = await this.prisma.hrEmployee.findFirst({
      where: { id: employeeId, tenantId, deletedAt: null },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    return employee;
  }

  private async assertRequesterOrManage(
    request: { requesterMembershipId: string },
    userId: string,
    tenantId: string,
  ) {
    const membership = await this.requireMembership(tenantId, userId);
    if (membership.id !== request.requesterMembershipId) {
      throw new BadRequestException('You can only edit your own requests');
    }
  }

  private summaryInclude() {
    return {
      workflowType: {
        select: { code: true, name: true },
      },
      requesterEmployee: {
        select: { firstName: true, lastName: true },
      },
      currentAssignee: {
        select: { firstName: true, lastName: true },
      },
    };
  }

  private detailInclude() {
    return {
      workflowType: {
        select: {
          code: true,
          name: true,
          requiresFinancialProcessing: true,
          requiresAccountingAddon: true,
          rules: true,
        },
      },
      requesterEmployee: {
        select: { firstName: true, lastName: true },
      },
      currentAssignee: {
        select: { firstName: true, lastName: true },
      },
      steps: {
        orderBy: { stepOrder: 'asc' as const },
        include: {
          assignee: {
            select: { firstName: true, lastName: true },
          },
        },
      },
      actions: {
        orderBy: { createdAt: 'asc' as const },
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
      },
      attachments: true,
    };
  }

  private toSummaryDto(row: {
    id: string;
    referenceNumber: string;
    workflowTypeId: string;
    status: string;
    title: string;
    amount: { toString(): string } | null;
    currency: string;
    requesterEmployeeId: string | null;
    currentAssigneeEmployeeId: string | null;
    submittedAt: Date | null;
    finallyApprovedAt: Date | null;
    lockVersion: number;
    createdAt: Date;
    updatedAt: Date;
    workflowType: { code: string; name: string };
    requesterEmployee?: { firstName: string; lastName: string } | null;
    currentAssignee?: { firstName: string; lastName: string } | null;
  }) {
    return {
      id: row.id,
      referenceNumber: row.referenceNumber,
      workflowTypeId: row.workflowTypeId,
      workflowTypeCode: row.workflowType.code,
      workflowTypeName: row.workflowType.name,
      status: row.status,
      title: row.title,
      amount: row.amount?.toString() ?? null,
      currency: row.currency,
      requesterEmployeeId: row.requesterEmployeeId,
      requesterName: row.requesterEmployee
        ? `${row.requesterEmployee.firstName} ${row.requesterEmployee.lastName}`.trim()
        : null,
      currentAssigneeEmployeeId: row.currentAssigneeEmployeeId,
      currentAssigneeName: row.currentAssignee
        ? `${row.currentAssignee.firstName} ${row.currentAssignee.lastName}`.trim()
        : null,
      submittedAt: row.submittedAt?.toISOString() ?? null,
      finallyApprovedAt: row.finallyApprovedAt?.toISOString() ?? null,
      lockVersion: row.lockVersion,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  toDetailDto(row: {
    id: string;
    referenceNumber: string;
    workflowTypeId: string;
    status: string;
    title: string;
    description: string | null;
    payload: unknown;
    amount: { toString(): string } | null;
    currency: string;
    departmentId: string | null;
    requesterMembershipId: string;
    requesterEmployeeId: string | null;
    currentAssigneeEmployeeId: string | null;
    version: number;
    requiresFinancialProcessing: boolean;
    financialStatus: string;
    submittedAt: Date | null;
    finallyApprovedAt: Date | null;
    completedAt: Date | null;
    lockVersion: number;
    createdAt: Date;
    updatedAt: Date;
    workflowType: {
      code: string;
      name: string;
      requiresFinancialProcessing: boolean;
      requiresAccountingAddon: boolean;
      rules: unknown;
    };
    requesterEmployee?: { firstName: string; lastName: string } | null;
    currentAssignee?: { firstName: string; lastName: string } | null;
    steps: Array<{
      id: string;
      stepOrder: number;
      status: string;
      assigneeEmployeeId: string;
      dueAt: Date | null;
      completedAt: Date | null;
      createdAt: Date;
      assignee: { firstName: string; lastName: string };
    }>;
    actions: Array<{
      id: string;
      actionType: string;
      actorMembershipId: string;
      actorEmployeeId: string | null;
      previousStatus: string;
      newStatus: string;
      comment: string | null;
      reason: string | null;
      nextAssigneeEmployeeId: string | null;
      createdAt: Date;
      actor: {
        user: {
          firstName: string | null;
          lastName: string | null;
          email: string;
        };
      };
    }>;
    attachments: Array<{
      id: string;
      fileName: string;
      filePath: string;
      mimeType: string | null;
      fileSize: number | null;
      mediaFileId: string | null;
      createdAt: Date;
    }>;
  }) {
    const summary = this.toSummaryDto(row);

    return {
      ...summary,
      description: row.description,
      payload: (row.payload ?? {}) as Record<string, unknown>,
      departmentId: row.departmentId,
      requesterMembershipId: row.requesterMembershipId,
      version: row.version,
      requiresFinancialProcessing: row.requiresFinancialProcessing,
      financialStatus: row.financialStatus,
      completedAt: row.completedAt?.toISOString() ?? null,
      steps: row.steps.map((step) => ({
        id: step.id,
        stepOrder: step.stepOrder,
        status: step.status,
        assigneeEmployeeId: step.assigneeEmployeeId,
        assigneeName:
          `${step.assignee.firstName} ${step.assignee.lastName}`.trim(),
        dueAt: step.dueAt?.toISOString() ?? null,
        completedAt: step.completedAt?.toISOString() ?? null,
        createdAt: step.createdAt.toISOString(),
      })),
      actions: row.actions.map((action) => ({
        id: action.id,
        actionType: action.actionType,
        actorMembershipId: action.actorMembershipId,
        actorEmployeeId: action.actorEmployeeId,
        actorName: action.actor.user
          ? [action.actor.user.firstName, action.actor.user.lastName]
              .filter(Boolean)
              .join(' ') || action.actor.user.email
          : null,
        previousStatus: action.previousStatus,
        newStatus: action.newStatus,
        comment: action.comment,
        reason: action.reason,
        nextAssigneeEmployeeId: action.nextAssigneeEmployeeId,
        createdAt: action.createdAt.toISOString(),
      })),
      attachments: row.attachments.map((attachment) => ({
        id: attachment.id,
        fileName: attachment.fileName,
        filePath: attachment.filePath,
        mimeType: attachment.mimeType,
        fileSize: attachment.fileSize,
        mediaFileId: attachment.mediaFileId,
        createdAt: attachment.createdAt.toISOString(),
      })),
    };
  }

  private emptyPage(page: number, limit: number) {
    return {
      data: [],
      meta: { page, limit, total: 0, totalPages: 1 },
    };
  }
}
