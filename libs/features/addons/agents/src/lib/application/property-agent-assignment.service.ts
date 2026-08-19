import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@saas/database';
import { PaginatedResult } from '@saas/domain-property';
import {
  CreatePropertyAgentAssignmentInput,
  UpdatePropertyAgentAssignmentInput,
} from '@saas/validation';

function formatAgentName(firstName: string, lastName: string) {
  return `${firstName} ${lastName}`.trim();
}

@Injectable()
export class PropertyAgentAssignmentService {
  constructor(private readonly prisma: PrismaService) {}

  private toDto(row: {
    id: string;
    agentId: string;
    agent: { firstName: string; lastName: string };
    propertyId: string | null;
    property: { name: string } | null;
    listingId: string | null;
    listing: { title: string } | null;
    leadId: string | null;
    role: string;
    status: string;
    commissionCalcMethod: string | null;
    commissionValue: { toString(): string } | null;
    commissionTrigger: string | null;
    assignedAt: Date;
    completedAt: Date | null;
    notes: string | null;
    createdAt: Date;
  }) {
    return {
      id: row.id,
      agentId: row.agentId,
      agentName: formatAgentName(row.agent.firstName, row.agent.lastName),
      propertyId: row.propertyId,
      propertyName: row.property?.name ?? null,
      listingId: row.listingId,
      listingTitle: row.listing?.title ?? null,
      leadId: row.leadId,
      role: row.role,
      status: row.status,
      commissionCalcMethod: row.commissionCalcMethod as
        | 'flat'
        | 'rate'
        | null,
      commissionValue: row.commissionValue?.toString() ?? null,
      commissionTrigger: row.commissionTrigger as
        | 'payment_received'
        | 'sale_closed'
        | null,
      assignedAt: row.assignedAt.toISOString(),
      completedAt: row.completedAt?.toISOString() ?? null,
      notes: row.notes,
      createdAt: row.createdAt.toISOString(),
    };
  }

  private include = {
    agent: { select: { firstName: true, lastName: true } },
    property: { select: { name: true } },
    listing: { select: { title: true } },
  } as const;

  async list(
    tenantId: string,
    query: {
      page: number;
      limit: number;
      agentId?: string;
      propertyId?: string;
      listingId?: string;
      status?: string;
    },
  ): Promise<PaginatedResult<ReturnType<typeof this.toDto>>> {
    const where = {
      tenantId,
      ...(query.agentId ? { agentId: query.agentId } : {}),
      ...(query.propertyId ? { propertyId: query.propertyId } : {}),
      ...(query.listingId ? { listingId: query.listingId } : {}),
      ...(query.status ? { status: query.status as never } : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.propertyAgentAssignment.count({ where }),
      this.prisma.propertyAgentAssignment.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ assignedAt: 'desc' }],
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

  async create(tenantId: string, input: CreatePropertyAgentAssignmentInput) {
    const agent = await this.prisma.propertyAgent.findFirst({
      where: { id: input.agentId, tenantId, deletedAt: null },
    });
    if (!agent) {
      throw new NotFoundException('Agent not found');
    }

    if (input.listingId) {
      const listing = await this.prisma.propertyListing.findFirst({
        where: { id: input.listingId, tenantId, deletedAt: null },
      });
      if (!listing) {
        throw new NotFoundException('Listing not found');
      }
    }

    const row = await this.prisma.propertyAgentAssignment.create({
      data: {
        tenantId,
        agentId: input.agentId,
        propertyId: input.propertyId ?? null,
        listingId: input.listingId ?? null,
        leadId: input.leadId ?? null,
        role: input.role,
        commissionCalcMethod: input.commissionCalcMethod ?? null,
        commissionValue:
          input.commissionValue !== undefined ? input.commissionValue : null,
        commissionTrigger: input.commissionTrigger ?? null,
        notes: input.notes?.trim() || null,
      },
      include: this.include,
    });

    return this.toDto(row);
  }

  async update(
    tenantId: string,
    id: string,
    input: UpdatePropertyAgentAssignmentInput,
  ) {
    const existing = await this.prisma.propertyAgentAssignment.findFirst({
      where: { id, tenantId },
    });
    if (!existing) {
      throw new NotFoundException('Assignment not found');
    }

    if (input.status === 'completed' && existing.status !== 'completed') {
      const row = await this.prisma.propertyAgentAssignment.update({
        where: { id },
        data: {
          ...(input.role !== undefined ? { role: input.role } : {}),
          ...(input.status !== undefined ? { status: input.status } : {}),
          ...(input.commissionCalcMethod !== undefined
            ? { commissionCalcMethod: input.commissionCalcMethod }
            : {}),
          ...(input.commissionValue !== undefined
            ? { commissionValue: input.commissionValue }
            : {}),
          ...(input.commissionTrigger !== undefined
            ? { commissionTrigger: input.commissionTrigger }
            : {}),
          ...(input.notes !== undefined
            ? { notes: input.notes?.trim() || null }
            : {}),
          completedAt: new Date(),
        },
        include: this.include,
      });
      return this.toDto(row);
    }

    if (input.status === 'active' && existing.status === 'completed') {
      throw new BadRequestException('Cannot reopen a completed assignment');
    }

    const row = await this.prisma.propertyAgentAssignment.update({
      where: { id },
      data: {
        ...(input.role !== undefined ? { role: input.role } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.commissionCalcMethod !== undefined
          ? { commissionCalcMethod: input.commissionCalcMethod }
          : {}),
        ...(input.commissionValue !== undefined
          ? { commissionValue: input.commissionValue }
          : {}),
        ...(input.commissionTrigger !== undefined
          ? { commissionTrigger: input.commissionTrigger }
          : {}),
        ...(input.notes !== undefined
          ? { notes: input.notes?.trim() || null }
          : {}),
      },
      include: this.include,
    });

    return this.toDto(row);
  }

  async findActiveForDeal(
    tenantId: string,
    filters: { listingId?: string | null; propertyId?: string | null },
  ) {
    const or: Array<Record<string, string>> = [];
    if (filters.listingId) {
      or.push({ listingId: filters.listingId });
    }
    if (filters.propertyId) {
      or.push({ propertyId: filters.propertyId });
    }
    if (!or.length) {
      return [];
    }

    return this.prisma.propertyAgentAssignment.findMany({
      where: {
        tenantId,
        status: 'active',
        OR: or,
      },
      include: {
        agent: true,
      },
    });
  }
}
