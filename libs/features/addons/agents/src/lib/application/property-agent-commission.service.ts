import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@saas/database';
import { PaginatedResult } from '@saas/domain-property';
import { CreateManualAgentCommissionInput } from '@saas/validation';
import { randomUUID } from 'crypto';
import {
  calculateCommissionAmount,
  nextAgentReference,
  resolveCommissionTerms,
} from './agent-commission.util';
import { PropertyAgentAssignmentService } from './property-agent-assignment.service';

function formatAgentName(firstName: string, lastName: string) {
  return `${firstName} ${lastName}`.trim();
}

@Injectable()
export class PropertyAgentCommissionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly assignments: PropertyAgentAssignmentService,
  ) {}

  private include = {
    agent: { select: { firstName: true, lastName: true } },
    property: { select: { name: true } },
    listing: { select: { title: true } },
  } as const;

  private toDto(row: {
    id: string;
    agentId: string;
    agent: { firstName: string; lastName: string };
    assignmentId: string | null;
    propertyId: string | null;
    property: { name: string } | null;
    listingId: string | null;
    listing: { title: string } | null;
    sourceType: string;
    sourceId: string | null;
    reference: string;
    description: string | null;
    baseAmount: { toString(): string };
    calcMethod: string;
    calcValue: { toString(): string };
    commissionAmount: { toString(): string };
    currency: string;
    status: string;
    payoutId: string | null;
    accruedAt: Date;
    approvedAt: Date | null;
    paidAt: Date | null;
    notes: string | null;
    createdAt: Date;
  }) {
    return {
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
    };
  }

  async list(
    tenantId: string,
    query: {
      page: number;
      limit: number;
      agentId?: string;
      status?: string;
      listingId?: string;
    },
  ): Promise<PaginatedResult<ReturnType<typeof this.toDto>>> {
    const where = {
      tenantId,
      ...(query.agentId ? { agentId: query.agentId } : {}),
      ...(query.status ? { status: query.status as never } : {}),
      ...(query.listingId ? { listingId: query.listingId } : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.propertyAgentCommission.count({ where }),
      this.prisma.propertyAgentCommission.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ accruedAt: 'desc' }],
        include: this.include,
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

  async createManual(tenantId: string, input: CreateManualAgentCommissionInput) {
    const agent = await this.prisma.propertyAgent.findFirst({
      where: { id: input.agentId, tenantId, deletedAt: null },
    });
    if (!agent) {
      throw new NotFoundException('Agent not found');
    }

    const commissionAmount = calculateCommissionAmount(
      input.baseAmount,
      input.calcMethod,
      input.calcValue,
    );

    const reference = await nextAgentReference('COM', () =>
      this.prisma.propertyAgentCommission.count({ where: { tenantId } }),
    );

    const row = await this.prisma.propertyAgentCommission.create({
      data: {
        tenantId,
        agentId: input.agentId,
        assignmentId: input.assignmentId ?? null,
        propertyId: input.propertyId ?? null,
        listingId: input.listingId ?? null,
        sourceType: 'manual',
        sourceId: randomUUID(),
        reference,
        description: input.description?.trim() || 'Manual commission',
        baseAmount: input.baseAmount,
        calcMethod: input.calcMethod,
        calcValue: input.calcValue,
        commissionAmount,
        notes: input.notes?.trim() || null,
      },
      include: this.include,
    });

    return this.toDto(row);
  }

  async accrueFromPayment(tenantId: string, paymentId: string) {
    const payment = await this.prisma.crmPayment.findFirst({
      where: { id: paymentId, tenantId },
      include: {
        invoice: {
          include: {
            lead: true,
          },
        },
        lead: true,
      },
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    if (payment.status !== 'completed') {
      throw new BadRequestException(
        'Commission can only accrue on completed payments',
      );
    }

    const lead = payment.lead ?? payment.invoice?.lead ?? null;
    const listingId = lead?.listingId ?? null;
    const propertyId = lead?.propertyId ?? null;
    const baseAmount = Number(payment.amount.toString());

    const assignmentRows = await this.assignments.findActiveForDeal(tenantId, {
      listingId,
      propertyId,
    });

    const created = [];
    for (const assignment of assignmentRows) {
      const terms = resolveCommissionTerms(assignment.agent, assignment);
      if (terms.trigger !== 'payment_received') {
        continue;
      }

      const existing = await this.prisma.propertyAgentCommission.findFirst({
        where: {
          tenantId,
          agentId: assignment.agentId,
          sourceType: 'crm_payment',
          sourceId: paymentId,
        },
      });
      if (existing) {
        continue;
      }

      const commissionAmount = calculateCommissionAmount(
        baseAmount,
        terms.calcMethod,
        terms.calcValue,
      );

      const reference = await nextAgentReference('COM', () =>
        this.prisma.propertyAgentCommission.count({ where: { tenantId } }),
      );

      const row = await this.prisma.propertyAgentCommission.create({
        data: {
          tenantId,
          agentId: assignment.agentId,
          assignmentId: assignment.id,
          propertyId: assignment.propertyId ?? propertyId,
          listingId: assignment.listingId ?? listingId,
          sourceType: 'crm_payment',
          sourceId: paymentId,
          reference,
          description: `Commission on payment ${payment.reference ?? paymentId.slice(0, 8)}`,
          baseAmount,
          calcMethod: terms.calcMethod,
          calcValue: terms.calcValue,
          commissionAmount,
        },
        include: this.include,
      });
      created.push(this.toDto(row));
    }

    return { created, count: created.length };
  }

  async accrueFromSale(
    tenantId: string,
    listingId: string,
    saleAmount?: number,
  ) {
    const listing = await this.prisma.propertyListing.findFirst({
      where: { id: listingId, tenantId, deletedAt: null },
    });
    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    const baseAmount =
      saleAmount ??
      Number(listing.price?.toString() ?? listing.rentalPrice?.toString() ?? '0');

    if (baseAmount <= 0) {
      throw new BadRequestException(
        'Sale amount is required when listing has no price',
      );
    }

    const assignmentRows = await this.assignments.findActiveForDeal(tenantId, {
      listingId,
      propertyId: listing.propertyId,
    });

    const created = [];
    for (const assignment of assignmentRows) {
      const terms = resolveCommissionTerms(assignment.agent, assignment);
      if (terms.trigger !== 'sale_closed') {
        continue;
      }

      const existing = await this.prisma.propertyAgentCommission.findFirst({
        where: {
          tenantId,
          agentId: assignment.agentId,
          sourceType: 'listing_sale',
          sourceId: listingId,
        },
      });
      if (existing) {
        continue;
      }

      const commissionAmount = calculateCommissionAmount(
        baseAmount,
        terms.calcMethod,
        terms.calcValue,
      );

      const reference = await nextAgentReference('COM', () =>
        this.prisma.propertyAgentCommission.count({ where: { tenantId } }),
      );

      const row = await this.prisma.propertyAgentCommission.create({
        data: {
          tenantId,
          agentId: assignment.agentId,
          assignmentId: assignment.id,
          propertyId: listing.propertyId,
          listingId,
          sourceType: 'listing_sale',
          sourceId: listingId,
          reference,
          description: `Commission on sale — ${listing.title}`,
          baseAmount,
          calcMethod: terms.calcMethod,
          calcValue: terms.calcValue,
          commissionAmount,
        },
        include: this.include,
      });
      created.push(this.toDto(row));
    }

    return { created, count: created.length };
  }

  async approve(tenantId: string, id: string) {
    const row = await this.requireCommission(tenantId, id);
    if (row.status !== 'accrued') {
      throw new BadRequestException('Only accrued commissions can be approved');
    }

    const updated = await this.prisma.propertyAgentCommission.update({
      where: { id },
      data: { status: 'approved', approvedAt: new Date() },
      include: this.include,
    });

    return this.toDto(updated);
  }

  async voidCommission(tenantId: string, id: string) {
    const row = await this.requireCommission(tenantId, id);
    if (row.status === 'paid') {
      throw new BadRequestException('Paid commissions cannot be voided');
    }

    const updated = await this.prisma.propertyAgentCommission.update({
      where: { id },
      data: { status: 'void', payoutId: null },
      include: this.include,
    });

    return this.toDto(updated);
  }

  private async requireCommission(tenantId: string, id: string) {
    const row = await this.prisma.propertyAgentCommission.findFirst({
      where: { id, tenantId },
    });
    if (!row) {
      throw new NotFoundException('Commission not found');
    }
    return row;
  }
}
