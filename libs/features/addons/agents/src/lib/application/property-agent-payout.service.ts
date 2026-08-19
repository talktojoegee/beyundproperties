import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@saas/database';
import { PaginatedResult } from '@saas/domain-property';
import { CreatePropertyAgentPayoutInput } from '@saas/validation';
import { nextAgentReference } from './agent-commission.util';

function formatAgentName(firstName: string, lastName: string) {
  return `${firstName} ${lastName}`.trim();
}

@Injectable()
export class PropertyAgentPayoutService {
  constructor(private readonly prisma: PrismaService) {}

  private toDto(
    row: {
      id: string;
      agentId: string;
      agent: { firstName: string; lastName: string };
      reference: string;
      totalAmount: { toString(): string };
      currency: string;
      status: string;
      paidAt: Date | null;
      notes: string | null;
      createdAt: Date;
    },
    commissionCount?: number,
  ) {
    return {
      id: row.id,
      agentId: row.agentId,
      agentName: formatAgentName(row.agent.firstName, row.agent.lastName),
      reference: row.reference,
      totalAmount: row.totalAmount.toString(),
      currency: row.currency,
      status: row.status,
      paidAt: row.paidAt?.toISOString() ?? null,
      notes: row.notes,
      commissionCount,
      createdAt: row.createdAt.toISOString(),
    };
  }

  async list(
    tenantId: string,
    query: {
      page: number;
      limit: number;
      agentId?: string;
      status?: string;
    },
  ): Promise<PaginatedResult<ReturnType<typeof this.toDto>>> {
    const where = {
      tenantId,
      ...(query.agentId ? { agentId: query.agentId } : {}),
      ...(query.status ? { status: query.status as never } : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.propertyAgentPayout.count({ where }),
      this.prisma.propertyAgentPayout.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ createdAt: 'desc' }],
        include: {
          agent: { select: { firstName: true, lastName: true } },
          _count: { select: { commissions: true } },
        },
      }),
    ]);

    return {
      data: rows.map((row) =>
        this.toDto(row, row._count.commissions),
      ),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async create(tenantId: string, input: CreatePropertyAgentPayoutInput) {
    const agent = await this.prisma.propertyAgent.findFirst({
      where: { id: input.agentId, tenantId, deletedAt: null },
    });
    if (!agent) {
      throw new NotFoundException('Agent not found');
    }

    const commissions = await this.prisma.propertyAgentCommission.findMany({
      where: {
        tenantId,
        id: { in: input.commissionIds },
        agentId: input.agentId,
        status: 'approved',
        payoutId: null,
      },
    });

    if (commissions.length !== input.commissionIds.length) {
      throw new BadRequestException(
        'All commissions must be approved and belong to this agent',
      );
    }

    const totalAmount = commissions.reduce(
      (sum, row) => sum + Number(row.commissionAmount.toString()),
      0,
    );

    const reference = await nextAgentReference('PAY', () =>
      this.prisma.propertyAgentPayout.count({ where: { tenantId } }),
    );

    const created = await this.prisma.propertyAgentPayout.create({
      data: {
        tenantId,
        agentId: input.agentId,
        reference,
        totalAmount,
        notes: input.notes?.trim() || null,
      },
      include: {
        agent: { select: { firstName: true, lastName: true } },
      },
    });

    await this.prisma.propertyAgentCommission.updateMany({
      where: { id: { in: input.commissionIds } },
      data: { payoutId: created.id },
    });

    return this.toDto(created, commissions.length);
  }

  async markPaid(tenantId: string, id: string) {
    const payout = await this.prisma.propertyAgentPayout.findFirst({
      where: { id, tenantId },
    });
    if (!payout) {
      throw new NotFoundException('Payout not found');
    }
    if (payout.status === 'paid') {
      throw new BadRequestException('Payout is already marked paid');
    }

    const paidAt = new Date();

    await this.prisma.$transaction(async (tx) => {
      await tx.propertyAgentPayout.update({
        where: { id },
        data: { status: 'paid', paidAt },
      });
      await tx.propertyAgentCommission.updateMany({
        where: { payoutId: id },
        data: { status: 'paid', paidAt },
      });
    });

    const updated = await this.prisma.propertyAgentPayout.findFirst({
      where: { id },
      include: {
        agent: { select: { firstName: true, lastName: true } },
        _count: { select: { commissions: true } },
      },
    });

    return this.toDto(updated!, updated!._count.commissions);
  }
}
