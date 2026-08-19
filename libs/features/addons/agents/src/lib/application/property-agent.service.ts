import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@saas/database';
import { PaginatedResult } from '@saas/domain-property';
import {
  CreatePropertyAgentInput,
  UpdatePropertyAgentInput,
} from '@saas/validation';

function formatAgentName(firstName: string, lastName: string) {
  return `${firstName} ${lastName}`.trim();
}

function sumAmounts(
  values: Array<{ toString(): string } | string | null | undefined>,
): string {
  let total = 0;

  for (const value of values) {
    if (value == null) continue;
    const amount = Number(
      typeof value === 'string' ? value : value.toString(),
    );
    if (!Number.isNaN(amount)) {
      total += amount;
    }
  }

  return total.toFixed(2);
}

@Injectable()
export class PropertyAgentService {
  constructor(private readonly prisma: PrismaService) {}

  private toDto(
    row: {
      id: string;
      agentCode: string | null;
      firstName: string;
      lastName: string;
      email: string | null;
      phone: string | null;
      jobTitle: string | null;
      status: string;
      employeeId: string | null;
      contactId: string | null;
      commissionCalcMethod: string;
      commissionValue: { toString(): string };
      commissionTrigger: string;
      bankName: string | null;
      bankAccountName: string | null;
      bankAccountNumber: string | null;
      notes: string | null;
      createdAt: Date;
      updatedAt: Date;
    },
    extras?: { activeAssignments?: number; accruedCommissionTotal?: string },
  ) {
    return {
      id: row.id,
      agentCode: row.agentCode,
      firstName: row.firstName,
      lastName: row.lastName,
      fullName: formatAgentName(row.firstName, row.lastName),
      email: row.email,
      phone: row.phone,
      jobTitle: row.jobTitle,
      status: row.status,
      employeeId: row.employeeId,
      contactId: row.contactId,
      commissionCalcMethod: row.commissionCalcMethod as 'flat' | 'rate',
      commissionValue: row.commissionValue.toString(),
      commissionTrigger: row.commissionTrigger as
        | 'payment_received'
        | 'sale_closed',
      bankName: row.bankName,
      bankAccountName: row.bankAccountName,
      bankAccountNumber: row.bankAccountNumber,
      notes: row.notes,
      activeAssignments: extras?.activeAssignments,
      accruedCommissionTotal: extras?.accruedCommissionTotal,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  async list(
    tenantId: string,
    query: {
      page: number;
      limit: number;
      search?: string;
      status?: string;
    },
  ): Promise<PaginatedResult<ReturnType<typeof this.toDto>>> {
    const where = {
      tenantId,
      deletedAt: null,
      ...(query.status ? { status: query.status as never } : {}),
      ...(query.search
        ? {
            OR: [
              {
                firstName: {
                  contains: query.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                lastName: {
                  contains: query.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                email: {
                  contains: query.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                agentCode: {
                  contains: query.search,
                  mode: 'insensitive' as const,
                },
              },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.propertyAgent.count({ where }),
      this.prisma.propertyAgent.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ updatedAt: 'desc' }],
      }),
    ]);

    return {
      data: rows.map((row) => this.toDto(row)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async listAll(tenantId: string) {
    const rows = await this.prisma.propertyAgent.findMany({
      where: { tenantId, deletedAt: null, status: 'active' },
      orderBy: [{ firstName: 'asc' }, { lastName: 'asc' }],
    });
    return rows.map((row) => this.toDto(row));
  }

  async getById(tenantId: string, id: string) {
    const agent = await this.requireAgent(tenantId, id);
    const [activeAssignments, accrued] = await Promise.all([
      this.prisma.propertyAgentAssignment.count({
        where: { tenantId, agentId: id, status: 'active' },
      }),
      this.prisma.propertyAgentCommission.aggregate({
        where: { tenantId, agentId: id, status: 'accrued' },
        _sum: { commissionAmount: true },
      }),
    ]);

    return this.toDto(agent, {
      activeAssignments,
      accruedCommissionTotal:
        accrued._sum.commissionAmount?.toString() ?? '0',
    });
  }

  async getProfile(tenantId: string, id: string) {
    const agent = await this.requireAgent(tenantId, id);

    const [
      employee,
      totalEarned,
      pending,
      paid,
      totalTransactions,
      completedTransactions,
      propertyGroups,
      completedValue,
    ] = await Promise.all([
      agent.employeeId
        ? this.prisma.hrEmployee.findFirst({
            where: { id: agent.employeeId, tenantId, deletedAt: null },
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              jobTitle: true,
            },
          })
        : Promise.resolve(null),
      this.prisma.propertyAgentCommission.aggregate({
        where: {
          tenantId,
          agentId: id,
          status: { not: 'void' },
        },
        _sum: { commissionAmount: true },
      }),
      this.prisma.propertyAgentCommission.aggregate({
        where: {
          tenantId,
          agentId: id,
          status: { in: ['accrued', 'approved'] },
        },
        _sum: { commissionAmount: true },
      }),
      this.prisma.propertyAgentCommission.aggregate({
        where: { tenantId, agentId: id, status: 'paid' },
        _sum: { commissionAmount: true },
      }),
      this.prisma.propertyAgentCommission.count({
        where: {
          tenantId,
          agentId: id,
          status: { not: 'void' },
        },
      }),
      this.prisma.propertyAgentCommission.count({
        where: { tenantId, agentId: id, status: 'paid' },
      }),
      this.prisma.propertyAgentCommission.groupBy({
        by: ['propertyId'],
        where: {
          tenantId,
          agentId: id,
          status: { not: 'void' },
          propertyId: { not: null },
        },
      }),
      this.prisma.propertyAgentCommission.aggregate({
        where: { tenantId, agentId: id, status: 'paid' },
        _sum: { baseAmount: true },
      }),
    ]);

    const commissionRows = await this.prisma.propertyAgentCommission.findMany({
      where: {
        tenantId,
        agentId: id,
        status: { not: 'void' },
      },
      include: {
        property: {
          select: {
            id: true,
            name: true,
            propertyCode: true,
            city: true,
          },
        },
        listing: { select: { id: true, title: true } },
      },
      orderBy: { accruedAt: 'desc' },
    });

    const propertySummaries = new Map<
      string,
      {
        propertyId: string | null;
        propertyName: string | null;
        propertyCode: string | null;
        city: string | null;
        listingId: string | null;
        listingTitle: string | null;
        transactionCount: number;
        baseAmounts: Array<{ toString(): string }>;
        commissionAmounts: Array<{ toString(): string }>;
        pendingAmounts: Array<{ toString(): string }>;
        paidAmounts: Array<{ toString(): string }>;
        lastAccruedAt: Date | null;
      }
    >();

    for (const row of commissionRows) {
      const key =
        row.propertyId ??
        (row.listingId ? `listing:${row.listingId}` : 'unlinked');
      const existing = propertySummaries.get(key) ?? {
        propertyId: row.propertyId,
        propertyName: row.property?.name ?? null,
        propertyCode: row.property?.propertyCode ?? null,
        city: row.property?.city ?? null,
        listingId: row.listingId,
        listingTitle: row.listing?.title ?? null,
        transactionCount: 0,
        baseAmounts: [],
        commissionAmounts: [],
        pendingAmounts: [],
        paidAmounts: [],
        lastAccruedAt: null,
      };

      existing.transactionCount += 1;
      existing.baseAmounts.push(row.baseAmount);
      existing.commissionAmounts.push(row.commissionAmount);

      if (row.status === 'accrued' || row.status === 'approved') {
        existing.pendingAmounts.push(row.commissionAmount);
      }

      if (row.status === 'paid') {
        existing.paidAmounts.push(row.commissionAmount);
      }

      if (
        !existing.lastAccruedAt ||
        row.accruedAt.getTime() > existing.lastAccruedAt.getTime()
      ) {
        existing.lastAccruedAt = row.accruedAt;
      }

      propertySummaries.set(key, existing);
    }

    const properties = [...propertySummaries.values()]
      .map((row) => ({
        propertyId: row.propertyId,
        propertyName: row.propertyName,
        propertyCode: row.propertyCode,
        city: row.city,
        listingId: row.listingId,
        listingTitle: row.listingTitle,
        transactionCount: row.transactionCount,
        totalBaseAmount: sumAmounts(row.baseAmounts),
        totalCommission: sumAmounts(row.commissionAmounts),
        pendingCommission: sumAmounts(row.pendingAmounts),
        paidCommission: sumAmounts(row.paidAmounts),
        lastAccruedAt: row.lastAccruedAt?.toISOString() ?? null,
      }))
      .sort(
        (left, right) =>
          Number(right.totalCommission) - Number(left.totalCommission),
      );

    const agentDto = this.toDto(agent);
    const commissionRate =
      agent.commissionCalcMethod === 'rate'
        ? Number(agent.commissionValue.toString())
        : null;

    return {
      agent: {
        ...agentDto,
        specialization: agent.jobTitle,
        licenseNumber: agent.agentCode,
      },
      stats: {
        totalCommissionEarned:
          totalEarned._sum.commissionAmount?.toString() ?? '0',
        pendingCommission: pending._sum.commissionAmount?.toString() ?? '0',
        paidCommission: paid._sum.commissionAmount?.toString() ?? '0',
        totalTransactions,
        completedTransactions,
        propertiesWithCommission: propertyGroups.length,
        totalValueCompleted: completedValue._sum.baseAmount?.toString() ?? '0',
        estimatedCommission: pending._sum.commissionAmount?.toString() ?? '0',
        commissionRate,
      },
      properties,
      employee: employee
        ? {
            id: employee.id,
            fullName: formatAgentName(employee.firstName, employee.lastName),
            email: employee.email,
            jobTitle: employee.jobTitle,
            roles: [] as string[],
          }
        : null,
    };
  }

  async create(tenantId: string, input: CreatePropertyAgentInput) {
    if (input.agentCode) {
      const existing = await this.prisma.propertyAgent.findFirst({
        where: { tenantId, agentCode: input.agentCode, deletedAt: null },
      });
      if (existing) {
        throw new ConflictException('Agent code already in use');
      }
    }

    const row = await this.prisma.propertyAgent.create({
      data: {
        tenantId,
        agentCode: input.agentCode?.trim() || null,
        firstName: input.firstName,
        lastName: input.lastName,
        email: input.email?.trim() || null,
        phone: input.phone?.trim() || null,
        jobTitle: input.jobTitle?.trim() || null,
        status: input.status,
        employeeId: input.employeeId ?? null,
        contactId: input.contactId ?? null,
        commissionCalcMethod: input.commissionCalcMethod,
        commissionValue: input.commissionValue,
        commissionTrigger: input.commissionTrigger,
        bankName: input.bankName?.trim() || null,
        bankAccountName: input.bankAccountName?.trim() || null,
        bankAccountNumber: input.bankAccountNumber?.trim() || null,
        notes: input.notes?.trim() || null,
      },
    });

    return this.toDto(row);
  }

  async update(tenantId: string, id: string, input: UpdatePropertyAgentInput) {
    await this.requireAgent(tenantId, id);

    if (input.agentCode) {
      const existing = await this.prisma.propertyAgent.findFirst({
        where: {
          tenantId,
          agentCode: input.agentCode,
          deletedAt: null,
          NOT: { id },
        },
      });
      if (existing) {
        throw new ConflictException('Agent code already in use');
      }
    }

    const row = await this.prisma.propertyAgent.update({
      where: { id },
      data: {
        ...(input.agentCode !== undefined
          ? { agentCode: input.agentCode?.trim() || null }
          : {}),
        ...(input.firstName !== undefined
          ? { firstName: input.firstName }
          : {}),
        ...(input.lastName !== undefined ? { lastName: input.lastName } : {}),
        ...(input.email !== undefined
          ? { email: input.email?.trim() || null }
          : {}),
        ...(input.phone !== undefined
          ? { phone: input.phone?.trim() || null }
          : {}),
        ...(input.jobTitle !== undefined
          ? { jobTitle: input.jobTitle?.trim() || null }
          : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.employeeId !== undefined
          ? { employeeId: input.employeeId ?? null }
          : {}),
        ...(input.contactId !== undefined
          ? { contactId: input.contactId ?? null }
          : {}),
        ...(input.commissionCalcMethod !== undefined
          ? { commissionCalcMethod: input.commissionCalcMethod }
          : {}),
        ...(input.commissionValue !== undefined
          ? { commissionValue: input.commissionValue }
          : {}),
        ...(input.commissionTrigger !== undefined
          ? { commissionTrigger: input.commissionTrigger }
          : {}),
        ...(input.bankName !== undefined
          ? { bankName: input.bankName?.trim() || null }
          : {}),
        ...(input.bankAccountName !== undefined
          ? { bankAccountName: input.bankAccountName?.trim() || null }
          : {}),
        ...(input.bankAccountNumber !== undefined
          ? { bankAccountNumber: input.bankAccountNumber?.trim() || null }
          : {}),
        ...(input.notes !== undefined
          ? { notes: input.notes?.trim() || null }
          : {}),
      },
    });

    return this.toDto(row);
  }

  async archive(tenantId: string, id: string) {
    await this.requireAgent(tenantId, id);
    await this.prisma.propertyAgent.update({
      where: { id },
      data: { deletedAt: new Date(), status: 'inactive' },
    });
    return { success: true };
  }

  async getOverview(tenantId: string) {
    const monthStart = new Date(
      new Date().getFullYear(),
      new Date().getMonth(),
      1,
    );

    const [
      activeAgents,
      activeAssignments,
      accruedAgg,
      approvedAgg,
      paidMonthAgg,
      recentCommissions,
    ] = await Promise.all([
      this.prisma.propertyAgent.count({
        where: { tenantId, deletedAt: null, status: 'active' },
      }),
      this.prisma.propertyAgentAssignment.count({
        where: { tenantId, status: 'active' },
      }),
      this.prisma.propertyAgentCommission.aggregate({
        where: { tenantId, status: 'accrued' },
        _count: true,
        _sum: { commissionAmount: true },
      }),
      this.prisma.propertyAgentCommission.aggregate({
        where: { tenantId, status: 'approved' },
        _count: true,
        _sum: { commissionAmount: true },
      }),
      this.prisma.propertyAgentCommission.aggregate({
        where: {
          tenantId,
          status: 'paid',
          paidAt: { gte: monthStart },
        },
        _count: true,
        _sum: { commissionAmount: true },
      }),
      this.prisma.propertyAgentCommission.findMany({
        where: { tenantId },
        orderBy: { accruedAt: 'desc' },
        take: 8,
        include: {
          agent: {
            select: { firstName: true, lastName: true },
          },
          property: { select: { name: true } },
          listing: { select: { title: true } },
        },
      }),
    ]);

    return {
      activeAgents,
      activeAssignments,
      accruedCommissions: {
        count: accruedAgg._count,
        total: accruedAgg._sum.commissionAmount?.toString() ?? '0',
      },
      approvedCommissions: {
        count: approvedAgg._count,
        total: approvedAgg._sum.commissionAmount?.toString() ?? '0',
      },
      paidThisMonth: {
        count: paidMonthAgg._count,
        total: paidMonthAgg._sum.commissionAmount?.toString() ?? '0',
      },
      recentCommissions: recentCommissions.map((row) => ({
        id: row.id,
        agentId: row.agentId,
        agentName: formatAgentName(
          row.agent.firstName,
          row.agent.lastName,
        ),
        assignmentId: row.assignmentId,
        propertyId: row.propertyId,
        propertyName: row.property?.name ?? null,
        listingId: row.listingId,
        listingTitle: row.listing?.title ?? null,
        sourceType: row.sourceType,
        sourceId: row.sourceId,
        reference: row.reference,
        description: row.description,
        baseAmount: row.baseAmount.toString(),
        calcMethod: row.calcMethod as 'flat' | 'rate',
        calcValue: row.calcValue.toString(),
        commissionAmount: row.commissionAmount.toString(),
        currency: row.currency,
        status: row.status,
        payoutId: row.payoutId,
        accruedAt: row.accruedAt.toISOString(),
        approvedAt: row.approvedAt?.toISOString() ?? null,
        paidAt: row.paidAt?.toISOString() ?? null,
        notes: row.notes,
        createdAt: row.createdAt.toISOString(),
      })),
    };
  }

  private async requireAgent(tenantId: string, id: string) {
    const agent = await this.prisma.propertyAgent.findFirst({
      where: { id, tenantId, deletedAt: null },
    });
    if (!agent) {
      throw new NotFoundException('Agent not found');
    }
    return agent;
  }
}
