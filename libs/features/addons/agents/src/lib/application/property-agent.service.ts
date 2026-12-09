import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@saas/database';
import { PaginatedResult } from '@saas/domain-property';
import { TtlCache } from '@saas/utils';
import {
  CreatePropertyAgentInput,
  UpdatePropertyAgentInput,
} from '@saas/validation';

const OVERVIEW_TTL_MS = 45_000;
const ANALYTICS_TTL_MS = 60_000;

function formatAgentName(firstName: string, lastName: string) {
  return `${firstName} ${lastName}`.trim();
}

const DEAL_STAGES_TOTAL = 5;

const MONTH_INITIALS = [
  'J',
  'F',
  'M',
  'A',
  'M',
  'J',
  'J',
  'A',
  'S',
  'O',
  'N',
  'D',
] as const;

function formatMonthLabel(monthIndex: number) {
  return MONTH_INITIALS[monthIndex] ?? '?';
}

function mapAssignmentToDeal(
  row: {
    id: string;
    agentId: string;
    agent: { firstName: string; lastName: string };
    property: { name: string; city: string | null } | null;
    listing: {
      title: string;
      price: { toString(): string } | null;
      rentalPrice: { toString(): string } | null;
      currency: string;
    } | null;
    role: string;
    assignedAt: Date;
    commissions: Array<{ status: string }>;
  },
  now: Date,
) {
  const statuses = new Set(row.commissions.map((item) => item.status));
  let stagesCompleted = 1;
  if (statuses.has('accrued')) stagesCompleted = 2;
  if (statuses.has('approved')) stagesCompleted = Math.max(stagesCompleted, 4);
  if (statuses.has('paid')) stagesCompleted = DEAL_STAGES_TOTAL;

  const daysSinceAssigned = Math.floor(
    (now.getTime() - row.assignedAt.getTime()) / (1000 * 60 * 60 * 24),
  );
  const gapStageIndex =
    daysSinceAssigned > 21 && stagesCompleted < 3 ? 2 : null;

  const title = row.listing?.title ?? row.property?.name ?? 'Active assignment';
  const subtitle = row.property?.city ?? null;
  const amount =
    row.listing?.price?.toString() ??
    row.listing?.rentalPrice?.toString() ??
    null;

  return {
    id: row.id,
    agentId: row.agentId,
    agentName: formatAgentName(row.agent.firstName, row.agent.lastName),
    title,
    subtitle,
    amount,
    currency: row.listing?.currency ?? 'NGN',
    role: row.role,
    stagesCompleted,
    stagesTotal: DEAL_STAGES_TOTAL,
    gapStageIndex,
  };
}

function mapVisitToSchedule(row: {
  id: string;
  visitedAt: Date;
  outcome: string | null;
  agent: { firstName: string; lastName: string };
  property: { name: string } | null;
  listing: { title: string } | null;
}) {
  const timeLabel = row.visitedAt.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
  const title = row.listing?.title ?? row.property?.name ?? 'Property visit';
  const subtitle = formatAgentName(row.agent.firstName, row.agent.lastName);
  return {
    id: row.id,
    timeLabel,
    title,
    subtitle,
    kind: 'visit' as const,
    tone: visitToneFromOutcome(row.outcome),
  };
}

function visitToneFromOutcome(
  outcome: string | null,
): 'showing' | 'photos' | 'inspection' | 'call' | 'other' {
  switch (outcome) {
    case 'offer_made':
    case 'interested':
      return 'showing';
    case 'follow_up':
      return 'call';
    case 'closed':
      return 'inspection';
    default:
      return 'photos';
  }
}

function mapActivityToSchedule(row: {
  id: string;
  subject: string;
  dueAt: Date | null;
  type: string;
}) {
  const timeLabel = row.dueAt
    ? row.dueAt.toLocaleTimeString(undefined, {
        hour: 'numeric',
        minute: '2-digit',
      })
    : 'All day';
  const tone =
    row.type === 'call' ? 'call' : row.type === 'meeting' ? 'showing' : 'other';
  return {
    id: row.id,
    timeLabel,
    title: row.subject,
    subtitle: row.type.replace(/_/g, ' '),
    kind: 'activity' as const,
    tone,
  };
}

function buildFollowUps(
  commissions: Array<{
    id: string;
    agent: { firstName: string; lastName: string };
    property: { name: string } | null;
    listing: { title: string } | null;
    commissionAmount: { toString(): string };
    accruedAt: Date;
  }>,
  activities: Array<{
    id: string;
    subject: string;
    dueAt: Date | null;
    completedAt: Date | null;
  }>,
  now: Date,
) {
  const items = [
    ...commissions.map((row) => ({
      id: row.id,
      title: `Approve commission · ${formatAgentName(row.agent.firstName, row.agent.lastName)}`,
      subtitle:
        row.listing?.title ??
        row.property?.name ??
        `₦${Number(row.commissionAmount.toString()).toLocaleString()}`,
      dueAt: row.accruedAt.toISOString(),
      overdue: row.accruedAt.getTime() < now.getTime() - 7 * 86400000,
      kind: 'commission' as const,
      completed: false,
    })),
    ...activities
      .filter((row) => !row.completedAt)
      .map((row) => ({
        id: row.id,
        title: row.subject,
        subtitle: 'CRM follow-up',
        dueAt: row.dueAt?.toISOString() ?? null,
        overdue: Boolean(row.dueAt && row.dueAt.getTime() < now.getTime()),
        kind: 'activity' as const,
        completed: false,
      })),
  ];

  return items.slice(0, 10);
}

function sumAmounts(
  values: Array<{ toString(): string } | string | null | undefined>,
): string {
  let total = 0;

  for (const value of values) {
    if (value == null) continue;
    const amount = Number(typeof value === 'string' ? value : value.toString());
    if (!Number.isNaN(amount)) {
      total += amount;
    }
  }

  return total.toFixed(2);
}

@Injectable()
export class PropertyAgentService {
  private readonly overviewCache = new TtlCache<unknown>(OVERVIEW_TTL_MS);
  private readonly analyticsCache = new TtlCache<unknown>(ANALYTICS_TTL_MS);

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
      accruedCommissionTotal: accrued._sum.commissionAmount?.toString() ?? '0',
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

  private buildCalendarYearMonthBuckets(year: number) {
    const buckets: Array<{
      start: Date;
      end: Date;
      key: string;
      label: string;
    }> = [];

    for (let month = 0; month < 12; month += 1) {
      const start = new Date(year, month, 1);
      const end = new Date(year, month + 1, 0, 23, 59, 59, 999);
      buckets.push({
        start,
        end,
        key: `${year}-${String(month + 1).padStart(2, '0')}`,
        label: formatMonthLabel(month),
      });
    }

    return buckets;
  }

  private async buildCalendarYearTrends(tenantId: string, now: Date) {
    const year = now.getFullYear();
    const buckets = this.buildCalendarYearMonthBuckets(year);
    const yearStart = buckets[0]?.start;
    const yearEnd = buckets[buckets.length - 1]?.end;
    if (!yearStart || !yearEnd) {
      return { monthlyPaidTrend: [], monthlyEarnedTrend: [] };
    }

    const [paidRows, earnedRows] = await Promise.all([
      this.prisma.propertyAgentCommission.findMany({
        where: {
          tenantId,
          status: 'paid',
          paidAt: { gte: yearStart, lte: yearEnd },
        },
        select: { paidAt: true, commissionAmount: true },
      }),
      this.prisma.propertyAgentCommission.findMany({
        where: {
          tenantId,
          status: { not: 'void' },
          accruedAt: { gte: yearStart, lte: yearEnd },
        },
        select: { accruedAt: true, commissionAmount: true },
      }),
    ]);

    const paidByMonth = new Map<string, number>();
    for (const row of paidRows) {
      if (!row.paidAt) continue;
      const key = `${row.paidAt.getFullYear()}-${String(row.paidAt.getMonth() + 1).padStart(2, '0')}`;
      paidByMonth.set(
        key,
        (paidByMonth.get(key) ?? 0) + Number(row.commissionAmount),
      );
    }

    const earnedByMonth = new Map<string, number>();
    for (const row of earnedRows) {
      if (!row.accruedAt) continue;
      const key = `${row.accruedAt.getFullYear()}-${String(row.accruedAt.getMonth() + 1).padStart(2, '0')}`;
      earnedByMonth.set(
        key,
        (earnedByMonth.get(key) ?? 0) + Number(row.commissionAmount),
      );
    }

    return {
      monthlyPaidTrend: buckets.map((bucket) => ({
        key: bucket.key,
        label: bucket.label,
        amount: String(paidByMonth.get(bucket.key) ?? 0),
      })),
      monthlyEarnedTrend: buckets.map((bucket) => ({
        key: bucket.key,
        label: bucket.label,
        amount: String(earnedByMonth.get(bucket.key) ?? 0),
      })),
    };
  }

  private async buildCommissionSummaryByAgent(tenantId: string) {
    const [byStatus, payoutGroups, agents] = await Promise.all([
      this.prisma.propertyAgentCommission.groupBy({
        by: ['agentId', 'status'],
        where: {
          tenantId,
          status: { in: ['accrued', 'approved', 'paid'] },
        },
        _sum: { commissionAmount: true },
      }),
      this.prisma.propertyAgentPayout.groupBy({
        by: ['agentId'],
        where: { tenantId, status: 'paid' },
        _sum: { totalAmount: true },
      }),
      this.prisma.propertyAgent.findMany({
        where: { tenantId, deletedAt: null },
        select: { id: true, firstName: true, lastName: true },
      }),
    ]);

    const names = new Map(
      agents.map((agent) => [
        agent.id,
        formatAgentName(agent.firstName, agent.lastName),
      ]),
    );

    const totals = new Map<
      string,
      { earned: number; paid: number; pending: number; payoutsPaid: number }
    >();

    for (const row of byStatus) {
      const amount = Number(row._sum.commissionAmount ?? 0);
      const current = totals.get(row.agentId) ?? {
        earned: 0,
        paid: 0,
        pending: 0,
        payoutsPaid: 0,
      };
      current.earned += amount;
      if (row.status === 'paid') {
        current.paid += amount;
      }
      if (row.status === 'accrued' || row.status === 'approved') {
        current.pending += amount;
      }
      totals.set(row.agentId, current);
    }

    for (const row of payoutGroups) {
      const current = totals.get(row.agentId);
      if (!current) {
        continue;
      }
      current.payoutsPaid += Number(row._sum.totalAmount ?? 0);
    }

    return [...totals.entries()]
      .map(([agentId, sums]) => ({
        agentId,
        agentName: names.get(agentId) ?? 'Unknown agent',
        earned: sums.earned.toFixed(2),
        paid: sums.paid.toFixed(2),
        pending: sums.pending.toFixed(2),
        payoutsPaid: sums.payoutsPaid.toFixed(2),
      }))
      .sort((left, right) => Number(right.earned) - Number(left.earned))
      .slice(0, 20);
  }

  private async loadSpotlightAgent(tenantId: string) {
    const assignmentCounts = await this.prisma.propertyAgentAssignment.groupBy({
      by: ['agentId'],
      where: { tenantId, status: 'active' },
      _count: { _all: true },
    });

    if (!assignmentCounts.length) {
      return null;
    }

    assignmentCounts.sort(
      (left, right) => right._count._all - left._count._all,
    );
    const top = assignmentCounts[0];

    const agent = await this.prisma.propertyAgent.findFirst({
      where: { id: top.agentId, tenantId, deletedAt: null },
    });

    if (!agent) {
      return null;
    }

    const accruedAgg = await this.prisma.propertyAgentCommission.aggregate({
      where: {
        tenantId,
        agentId: agent.id,
        status: { in: ['accrued', 'approved'] },
      },
      _sum: { commissionAmount: true },
    });

    const accruedTotal = accruedAgg._sum.commissionAmount?.toString() ?? '0';
    const matchPercent = Math.min(
      99,
      55 + top._count._all * 8 + (Number(accruedTotal) > 0 ? 12 : 0),
    );
    const summary =
      agent.notes?.trim() ||
      `${top._count._all} active assignment${top._count._all === 1 ? '' : 's'} · ${formatAgentName(agent.firstName, agent.lastName)} is your top performer this week.`;

    return {
      agentId: agent.id,
      agentName: formatAgentName(agent.firstName, agent.lastName),
      jobTitle: agent.jobTitle,
      matchPercent,
      summary,
      activeAssignments: top._count._all,
      email: agent.email,
      phone: agent.phone,
    };
  }

  async getStats(tenantId: string) {
    const yearStart = new Date(new Date().getFullYear(), 0, 1);
    const agentWhere = { tenantId, deletedAt: null };

    const [
      agentsTotal,
      agentStatusGroups,
      assignmentGroups,
      commissionGroups,
      pendingAmountAgg,
      paidYtdAmountAgg,
      payoutGroups,
      payoutPaidAmountAgg,
      payoutDraftAmountAgg,
    ] = await Promise.all([
      this.prisma.propertyAgent.count({ where: agentWhere }),
      this.prisma.propertyAgent.groupBy({
        by: ['status'],
        where: agentWhere,
        _count: { _all: true },
      }),
      this.prisma.propertyAgentAssignment.groupBy({
        by: ['status'],
        where: { tenantId },
        _count: { _all: true },
      }),
      this.prisma.propertyAgentCommission.groupBy({
        by: ['status'],
        where: { tenantId, status: { not: 'void' } },
        _count: { _all: true },
      }),
      this.prisma.propertyAgentCommission.aggregate({
        where: {
          tenantId,
          status: { in: ['accrued', 'approved'] },
        },
        _sum: { commissionAmount: true },
      }),
      this.prisma.propertyAgentCommission.aggregate({
        where: {
          tenantId,
          status: 'paid',
          paidAt: { gte: yearStart },
        },
        _sum: { commissionAmount: true },
      }),
      this.prisma.propertyAgentPayout.groupBy({
        by: ['status'],
        where: { tenantId },
        _count: { _all: true },
      }),
      this.prisma.propertyAgentPayout.aggregate({
        where: { tenantId, status: 'paid' },
        _sum: { totalAmount: true },
      }),
      this.prisma.propertyAgentPayout.aggregate({
        where: { tenantId, status: 'draft' },
        _sum: { totalAmount: true },
      }),
    ]);

    const countByStatus = <
      T extends { status: string; _count: { _all: number } },
    >(
      groups: T[],
      status: string,
    ) => groups.find((row) => row.status === status)?._count._all ?? 0;

    const sumGroupCounts = <T extends { _count: { _all: number } }>(
      groups: T[],
    ) => groups.reduce((sum, row) => sum + row._count._all, 0);

    return {
      agents: {
        total: agentsTotal,
        active: countByStatus(agentStatusGroups, 'active'),
        inactive: countByStatus(agentStatusGroups, 'inactive'),
        suspended: countByStatus(agentStatusGroups, 'suspended'),
      },
      assignments: {
        total: sumGroupCounts(assignmentGroups),
        active: countByStatus(assignmentGroups, 'active'),
        completed: countByStatus(assignmentGroups, 'completed'),
        cancelled: countByStatus(assignmentGroups, 'cancelled'),
      },
      commissions: {
        total: sumGroupCounts(commissionGroups),
        accrued: countByStatus(commissionGroups, 'accrued'),
        approved: countByStatus(commissionGroups, 'approved'),
        paid: countByStatus(commissionGroups, 'paid'),
        pendingAmount:
          pendingAmountAgg._sum.commissionAmount?.toString() ?? '0',
        paidYtdAmount:
          paidYtdAmountAgg._sum.commissionAmount?.toString() ?? '0',
      },
      payouts: {
        total: sumGroupCounts(payoutGroups),
        draft: countByStatus(payoutGroups, 'draft'),
        paid: countByStatus(payoutGroups, 'paid'),
        draftAmount: payoutDraftAmountAgg._sum.totalAmount?.toString() ?? '0',
        paidAmount: payoutPaidAmountAgg._sum.totalAmount?.toString() ?? '0',
      },
    };
  }

  async getCommissionAnalytics(tenantId: string) {
    const cacheKey = `agents-analytics:${tenantId}`;
    const cached = this.analyticsCache.get(cacheKey);
    if (cached) {
      return cached;
    }

    const now = new Date();
    const [calendarYearTrends, commissionSummaryByAgent] = await Promise.all([
      this.buildCalendarYearTrends(tenantId, now),
      this.buildCommissionSummaryByAgent(tenantId),
    ]);
    const { monthlyPaidTrend, monthlyEarnedTrend } = calendarYearTrends;
    const payload = {
      monthlyPaidTrend,
      monthlyEarnedTrend,
      commissionSummaryByAgent,
    };
    this.analyticsCache.set(cacheKey, payload);
    return payload;
  }

  async getOverview(tenantId: string) {
    const cacheKey = `agents-overview:${tenantId}`;
    const cached = this.overviewCache.get(cacheKey);
    if (cached) {
      return cached;
    }

    const overview = await this.computeOverview(tenantId);
    this.overviewCache.set(cacheKey, overview);
    return overview;
  }

  private async computeOverview(tenantId: string) {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const yearStart = new Date(now.getFullYear(), 0, 1);
    const dayStart = new Date(now);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(now);
    dayEnd.setHours(23, 59, 59, 999);

    const [
      activeAgents,
      activeAssignments,
      accruedAgg,
      approvedAgg,
      paidMonthAgg,
      paidYtdAgg,
      recentCommissions,
      recentPayoutRows,
      activeDealRows,
      visitRows,
      activityRows,
      accruedForFollowUp,
      spotlight,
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
      this.prisma.propertyAgentCommission.aggregate({
        where: {
          tenantId,
          status: 'paid',
          paidAt: { gte: yearStart },
        },
        _sum: { commissionAmount: true },
      }),
      this.prisma.propertyAgentCommission.findMany({
        where: { tenantId },
        orderBy: { accruedAt: 'desc' },
        take: 10,
        include: {
          agent: {
            select: { firstName: true, lastName: true },
          },
          property: { select: { name: true } },
          listing: { select: { title: true } },
        },
      }),
      this.prisma.propertyAgentPayout.findMany({
        where: { tenantId },
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: {
          agent: { select: { firstName: true, lastName: true } },
          _count: { select: { commissions: true } },
        },
      }),
      this.prisma.propertyAgentAssignment.findMany({
        where: { tenantId, status: 'active' },
        take: 10,
        orderBy: { assignedAt: 'desc' },
        include: {
          agent: { select: { firstName: true, lastName: true } },
          property: { select: { name: true, city: true } },
          listing: {
            select: {
              title: true,
              price: true,
              rentalPrice: true,
              currency: true,
            },
          },
          commissions: { select: { status: true } },
        },
      }),
      this.prisma.propertyAgentVisit.findMany({
        where: {
          tenantId,
          visitedAt: { gte: dayStart, lte: dayEnd },
        },
        orderBy: { visitedAt: 'asc' },
        take: 8,
        include: {
          agent: { select: { firstName: true, lastName: true } },
          property: { select: { name: true } },
          listing: { select: { title: true } },
        },
      }),
      this.prisma.crmActivity.findMany({
        where: {
          tenantId,
          completedAt: null,
          OR: [
            { dueAt: { gte: dayStart, lte: dayEnd } },
            { dueAt: { lt: now } },
          ],
        },
        orderBy: [{ dueAt: 'asc' }, { createdAt: 'desc' }],
        take: 10,
      }),
      this.prisma.propertyAgentCommission.findMany({
        where: { tenantId, status: 'accrued' },
        orderBy: { accruedAt: 'asc' },
        take: 8,
        include: {
          agent: { select: { firstName: true, lastName: true } },
          property: { select: { name: true } },
          listing: { select: { title: true } },
        },
      }),
      this.loadSpotlightAgent(tenantId),
    ]);

    const paidYtdTotal = paidYtdAgg._sum.commissionAmount?.toString() ?? '0';
    const paidMonthTotal =
      paidMonthAgg._sum.commissionAmount?.toString() ?? '0';
    const commissionGoal = String(
      Math.max(
        Number(paidYtdTotal) * 1.25,
        Number(paidMonthTotal) * 12,
        3_000_000,
      ),
    );

    const dealsInProgress = activeDealRows.map((row) =>
      mapAssignmentToDeal(row, now),
    );
    const scheduleToday = [
      ...visitRows.map((row) => mapVisitToSchedule(row)),
      ...activityRows
        .filter((row) => row.dueAt)
        .map((row) => mapActivityToSchedule(row)),
    ]
      .sort((a, b) => a.timeLabel.localeCompare(b.timeLabel))
      .slice(0, 8);

    const followUps = buildFollowUps(accruedForFollowUp, activityRows, now);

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
        total: paidMonthTotal,
      },
      paidYtd: { total: paidYtdTotal },
      commissionGoal,
      monthlyPaidTrend: [],
      monthlyEarnedTrend: [],
      commissionSummaryByAgent: [],
      spotlight,
      dealsInProgress,
      scheduleToday,
      followUps,
      featuredListing: null,
      recentCommissions: recentCommissions.map((row) => ({
        id: row.id,
        agentId: row.agentId,
        agentName: formatAgentName(row.agent.firstName, row.agent.lastName),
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
      recentPayouts: recentPayoutRows.map((row) => ({
        id: row.id,
        agentId: row.agentId,
        agentName: formatAgentName(row.agent.firstName, row.agent.lastName),
        reference: row.reference,
        totalAmount: row.totalAmount.toString(),
        currency: row.currency,
        status: row.status,
        paidAt: row.paidAt?.toISOString() ?? null,
        notes: row.notes,
        commissionCount: row._count.commissions,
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
