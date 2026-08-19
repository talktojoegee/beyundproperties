import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@saas/database';
import { PaginatedResult } from '@saas/domain-property';
import {
  CreatePropertyAgentTerritoryInput,
  CreatePropertyAgentVisitInput,
  UpdatePropertyAgentTerritoryInput,
} from '@saas/validation';

function formatAgentName(firstName: string, lastName: string) {
  return `${firstName} ${lastName}`.trim();
}

@Injectable()
export class PropertyAgentVisitService {
  constructor(private readonly prisma: PrismaService) {}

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
    outcome: string;
    visitedAt: Date;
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
      outcome: row.outcome,
      visitedAt: row.visitedAt.toISOString(),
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
      listingId?: string;
    },
  ): Promise<PaginatedResult<ReturnType<typeof this.toDto>>> {
    const where = {
      tenantId,
      ...(query.agentId ? { agentId: query.agentId } : {}),
      ...(query.listingId ? { listingId: query.listingId } : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.propertyAgentVisit.count({ where }),
      this.prisma.propertyAgentVisit.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ visitedAt: 'desc' }],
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

  async create(tenantId: string, input: CreatePropertyAgentVisitInput) {
    const agent = await this.prisma.propertyAgent.findFirst({
      where: { id: input.agentId, tenantId, deletedAt: null },
    });
    if (!agent) {
      throw new NotFoundException('Agent not found');
    }

    const row = await this.prisma.propertyAgentVisit.create({
      data: {
        tenantId,
        agentId: input.agentId,
        assignmentId: input.assignmentId ?? null,
        propertyId: input.propertyId ?? null,
        listingId: input.listingId ?? null,
        outcome: input.outcome,
        visitedAt: new Date(input.visitedAt),
        notes: input.notes?.trim() || null,
      },
      include: this.include,
    });

    return this.toDto(row);
  }
}

@Injectable()
export class PropertyAgentTerritoryService {
  constructor(private readonly prisma: PrismaService) {}

  private include = {
    agent: { select: { firstName: true, lastName: true } },
    estate: { select: { name: true } },
  } as const;

  private toDto(row: {
    id: string;
    agentId: string;
    agent: { firstName: string; lastName: string };
    name: string;
    description: string | null;
    estateId: string | null;
    estate: { name: string } | null;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: row.id,
      agentId: row.agentId,
      agentName: formatAgentName(row.agent.firstName, row.agent.lastName),
      name: row.name,
      description: row.description,
      estateId: row.estateId,
      estateName: row.estate?.name ?? null,
      isActive: row.isActive,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  async list(
    tenantId: string,
    query: { page: number; limit: number; agentId?: string },
  ): Promise<PaginatedResult<ReturnType<typeof this.toDto>>> {
    const where = {
      tenantId,
      ...(query.agentId ? { agentId: query.agentId } : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.propertyAgentTerritory.count({ where }),
      this.prisma.propertyAgentTerritory.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ name: 'asc' }],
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

  async create(tenantId: string, input: CreatePropertyAgentTerritoryInput) {
    const agent = await this.prisma.propertyAgent.findFirst({
      where: { id: input.agentId, tenantId, deletedAt: null },
    });
    if (!agent) {
      throw new NotFoundException('Agent not found');
    }

    const row = await this.prisma.propertyAgentTerritory.create({
      data: {
        tenantId,
        agentId: input.agentId,
        name: input.name,
        description: input.description?.trim() || null,
        estateId: input.estateId ?? null,
        isActive: input.isActive ?? true,
      },
      include: this.include,
    });

    return this.toDto(row);
  }

  async update(
    tenantId: string,
    id: string,
    input: UpdatePropertyAgentTerritoryInput,
  ) {
    const existing = await this.prisma.propertyAgentTerritory.findFirst({
      where: { id, tenantId },
    });
    if (!existing) {
      throw new NotFoundException('Territory not found');
    }

    const row = await this.prisma.propertyAgentTerritory.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined
          ? { description: input.description?.trim() || null }
          : {}),
        ...(input.estateId !== undefined
          ? { estateId: input.estateId ?? null }
          : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
      include: this.include,
    });

    return this.toDto(row);
  }
}
