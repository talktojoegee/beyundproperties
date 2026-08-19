import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@saas/database';
import {
  CreateWorkflowAuthorizationLimitInput,
  CreateWorkflowDelegationInput,
  ListEligibleApproversInput,
} from '@saas/validation';
import { WorkflowTypeRules } from '../domain/workflow-rules';

@Injectable()
export class WorkflowAuthorizationService {
  constructor(private readonly prisma: PrismaService) {}

  async listAuthorizationLimits(tenantId: string) {
    const rows = await this.prisma.workflowAuthorizationLimit.findMany({
      where: { tenantId },
      orderBy: [{ isActive: 'desc' }, { createdAt: 'desc' }],
    });

    return rows.map((row) => this.limitToDto(row));
  }

  async createAuthorizationLimit(
    tenantId: string,
    input: CreateWorkflowAuthorizationLimitInput,
  ) {
    const created = await this.prisma.workflowAuthorizationLimit.create({
      data: {
        tenantId,
        workflowTypeId: input.workflowTypeId ?? null,
        employeeId: input.employeeId ?? null,
        roleSlug: input.roleSlug ?? null,
        designation: input.designation ?? null,
        departmentId: input.departmentId ?? null,
        currency: input.currency ?? 'NGN',
        minAmount: input.minAmount ?? null,
        maxAmount: input.maxAmount ?? null,
        isUnlimited: input.isUnlimited ?? false,
        effectiveFrom: input.effectiveFrom
          ? new Date(input.effectiveFrom)
          : null,
        effectiveTo: input.effectiveTo ? new Date(input.effectiveTo) : null,
        isActive: input.isActive ?? true,
      },
    });

    return this.limitToDto(created);
  }

  async listDelegations(tenantId: string) {
    const rows = await this.prisma.workflowDelegation.findMany({
      where: { tenantId },
      orderBy: [{ isActive: 'desc' }, { startsAt: 'desc' }],
      include: {
        delegator: {
          select: { firstName: true, lastName: true },
        },
        delegate: {
          select: { firstName: true, lastName: true },
        },
      },
    });

    return rows.map((row) => ({
      id: row.id,
      delegatorEmployeeId: row.delegatorEmployeeId,
      delegatorName: `${row.delegator.firstName} ${row.delegator.lastName}`.trim(),
      delegateEmployeeId: row.delegateEmployeeId,
      delegateName: `${row.delegate.firstName} ${row.delegate.lastName}`.trim(),
      workflowTypeId: row.workflowTypeId,
      departmentId: row.departmentId,
      reason: row.reason,
      startsAt: row.startsAt.toISOString(),
      endsAt: row.endsAt.toISOString(),
      isActive: row.isActive,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }));
  }

  async createDelegation(
    tenantId: string,
    input: CreateWorkflowDelegationInput,
  ) {
    if (input.delegatorEmployeeId === input.delegateEmployeeId) {
      throw new BadRequestException('Delegator and delegate must be different');
    }

    await this.requireEmployee(tenantId, input.delegatorEmployeeId);
    await this.requireEmployee(tenantId, input.delegateEmployeeId);

    const created = await this.prisma.workflowDelegation.create({
      data: {
        tenantId,
        delegatorEmployeeId: input.delegatorEmployeeId,
        delegateEmployeeId: input.delegateEmployeeId,
        workflowTypeId: input.workflowTypeId ?? null,
        departmentId: input.departmentId ?? null,
        reason: input.reason ?? null,
        startsAt: new Date(input.startsAt),
        endsAt: new Date(input.endsAt),
        isActive: input.isActive ?? true,
      },
      include: {
        delegator: { select: { firstName: true, lastName: true } },
        delegate: { select: { firstName: true, lastName: true } },
      },
    });

    return {
      id: created.id,
      delegatorEmployeeId: created.delegatorEmployeeId,
      delegatorName:
        `${created.delegator.firstName} ${created.delegator.lastName}`.trim(),
      delegateEmployeeId: created.delegateEmployeeId,
      delegateName:
        `${created.delegate.firstName} ${created.delegate.lastName}`.trim(),
      workflowTypeId: created.workflowTypeId,
      departmentId: created.departmentId,
      reason: created.reason,
      startsAt: created.startsAt.toISOString(),
      endsAt: created.endsAt.toISOString(),
      isActive: created.isActive,
      createdAt: created.createdAt.toISOString(),
      updatedAt: created.updatedAt.toISOString(),
    };
  }

  async findEligibleApprovers(
    tenantId: string,
    input: ListEligibleApproversInput,
    excludeEmployeeIds: string[] = [],
  ) {
    const excluded = [
      ...new Set(excludeEmployeeIds.filter(Boolean)),
    ];

    const employees = await this.prisma.hrEmployee.findMany({
      where: {
        tenantId,
        deletedAt: null,
        status: { not: 'terminated' },
        ...(excluded.length ? { id: { notIn: excluded } } : {}),
        ...(input.search
          ? {
              OR: [
                { firstName: { contains: input.search, mode: 'insensitive' } },
                { lastName: { contains: input.search, mode: 'insensitive' } },
                { jobTitle: { contains: input.search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      take: input.limit,
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
      include: {
        department: { select: { name: true } },
      },
    });

    const filtered = [];
    for (const employee of employees) {
      const allowed = await this.isWithinAuthorizationLimit(
        tenantId,
        employee.id,
        input.workflowTypeId,
        input.amount ?? null,
        input.currency ?? 'NGN',
      );
      if (allowed) {
        filtered.push(employee);
      }
    }

    return filtered.map((employee) => ({
      id: employee.id,
      firstName: employee.firstName,
      lastName: employee.lastName,
      fullName: `${employee.firstName} ${employee.lastName}`.trim(),
      jobTitle: employee.jobTitle,
      departmentName: employee.department?.name ?? null,
    }));
  }

  async resolveEffectiveAssignee(
    tenantId: string,
    assigneeEmployeeId: string,
    workflowTypeId?: string | null,
    departmentId?: string | null,
    now = new Date(),
  ) {
    const delegation = await this.prisma.workflowDelegation.findFirst({
      where: {
        tenantId,
        delegatorEmployeeId: assigneeEmployeeId,
        isActive: true,
        startsAt: { lte: now },
        endsAt: { gte: now },
        OR: [
          { workflowTypeId: null },
          ...(workflowTypeId ? [{ workflowTypeId }] : []),
        ],
        AND: [
          {
            OR: [
              { departmentId: null },
              ...(departmentId ? [{ departmentId }] : []),
            ],
          },
        ],
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!delegation) {
      return {
        employeeId: assigneeEmployeeId,
        delegationId: null as string | null,
      };
    }

    return {
      employeeId: delegation.delegateEmployeeId,
      delegationId: delegation.id,
    };
  }

  assertSegregationOfDuties(params: {
    rules: WorkflowTypeRules;
    action: 'approve' | 'final_approve';
    actorEmployeeId: string | null | undefined;
    requesterEmployeeId: string | null | undefined;
    previousAssigneeEmployeeId?: string | null;
  }) {
    const {
      rules,
      action,
      actorEmployeeId,
      requesterEmployeeId,
      previousAssigneeEmployeeId,
    } = params;

    if (
      rules.preventSelfApproval &&
      actorEmployeeId &&
      requesterEmployeeId &&
      actorEmployeeId === requesterEmployeeId
    ) {
      throw new BadRequestException('You cannot approve your own request');
    }

    if (
      action === 'final_approve' &&
      rules.preventRequesterFinalApproval &&
      actorEmployeeId &&
      requesterEmployeeId &&
      actorEmployeeId === requesterEmployeeId
    ) {
      throw new BadRequestException(
        'The requester cannot provide final approval on this request',
      );
    }

    if (
      rules.preventConsecutiveSameApprover &&
      actorEmployeeId &&
      previousAssigneeEmployeeId &&
      actorEmployeeId === previousAssigneeEmployeeId
    ) {
      throw new BadRequestException(
        'The same approver cannot act on consecutive steps',
      );
    }
  }

  assertAssigneeIsNotRequester(params: {
    rules: WorkflowTypeRules;
    assigneeEmployeeId: string | null | undefined;
    requesterEmployeeId: string | null | undefined;
    actorEmployeeId?: string | null;
  }) {
    const {
      rules,
      assigneeEmployeeId,
      requesterEmployeeId,
      actorEmployeeId,
    } = params;

    if (!assigneeEmployeeId) {
      return;
    }

    if (
      rules.preventSelfApproval &&
      requesterEmployeeId &&
      assigneeEmployeeId === requesterEmployeeId
    ) {
      throw new BadRequestException(
        'The requester cannot be assigned as an approver on their own request',
      );
    }

    if (
      rules.preventSelfApproval &&
      actorEmployeeId &&
      assigneeEmployeeId === actorEmployeeId &&
      (!requesterEmployeeId || requesterEmployeeId === actorEmployeeId)
    ) {
      throw new BadRequestException(
        'You cannot assign yourself as an approver on your own request',
      );
    }
  }

  async assertWithinAuthorizationLimit(
    tenantId: string,
    employeeId: string,
    workflowTypeId: string,
    amount: number | null,
    currency: string,
  ) {
    const allowed = await this.isWithinAuthorizationLimit(
      tenantId,
      employeeId,
      workflowTypeId,
      amount,
      currency,
    );

    if (!allowed) {
      throw new BadRequestException(
        'This approver is not authorized for the request amount',
      );
    }
  }

  private async isWithinAuthorizationLimit(
    tenantId: string,
    employeeId: string,
    workflowTypeId: string,
    amount: number | null,
    currency: string,
  ) {
    if (amount === null || amount === undefined) {
      return true;
    }

    const today = new Date();
    const limits = await this.prisma.workflowAuthorizationLimit.findMany({
      where: {
        tenantId,
        isActive: true,
        currency,
        AND: [
          { OR: [{ workflowTypeId: null }, { workflowTypeId }] },
          { OR: [{ employeeId: null }, { employeeId }] },
          {
            OR: [{ effectiveFrom: null }, { effectiveFrom: { lte: today } }],
          },
          { OR: [{ effectiveTo: null }, { effectiveTo: { gte: today } }] },
        ],
      },
    });

    if (limits.length === 0) {
      return true;
    }

    return limits.some((limit) => {
      if (limit.isUnlimited) {
        return true;
      }

      const min = limit.minAmount ? Number(limit.minAmount) : 0;
      const max = limit.maxAmount ? Number(limit.maxAmount) : Number.MAX_SAFE_INTEGER;
      return amount >= min && amount <= max;
    });
  }

  private async requireEmployee(tenantId: string, employeeId: string) {
    const employee = await this.prisma.hrEmployee.findFirst({
      where: { id: employeeId, tenantId, deletedAt: null },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    return employee;
  }

  private limitToDto(row: {
    id: string;
    workflowTypeId: string | null;
    employeeId: string | null;
    roleSlug: string | null;
    designation: string | null;
    departmentId: string | null;
    currency: string;
    minAmount: { toString(): string } | null;
    maxAmount: { toString(): string } | null;
    isUnlimited: boolean;
    effectiveFrom: Date | null;
    effectiveTo: Date | null;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: row.id,
      workflowTypeId: row.workflowTypeId,
      employeeId: row.employeeId,
      roleSlug: row.roleSlug,
      designation: row.designation,
      departmentId: row.departmentId,
      currency: row.currency,
      minAmount: row.minAmount?.toString() ?? null,
      maxAmount: row.maxAmount?.toString() ?? null,
      isUnlimited: row.isUnlimited,
      effectiveFrom: row.effectiveFrom?.toISOString().slice(0, 10) ?? null,
      effectiveTo: row.effectiveTo?.toISOString().slice(0, 10) ?? null,
      isActive: row.isActive,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }
}
