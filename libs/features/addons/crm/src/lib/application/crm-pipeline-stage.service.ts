import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@saas/database';
import { PaginatedResult } from '@saas/domain-property';
import {
  CreateCrmPipelineStageInput,
  UpdateCrmPipelineStageInput,
} from '@saas/validation';

export interface CrmPipelineStageSummary {
  id: string;
  slug: string;
  label: string;
  color: string;
  sortOrder: number;
  isDefault: boolean;
  isSystem: boolean;
  isWon: boolean;
  isLost: boolean;
  leadCount: number;
  createdAt: string;
}

export const DEFAULT_CRM_PIPELINE_STAGES = [
  {
    slug: 'new',
    label: 'New',
    color: 'blue',
    sortOrder: 0,
    isDefault: true,
    isSystem: true,
    isWon: false,
    isLost: false,
  },
  {
    slug: 'contacted',
    label: 'Contacted',
    color: 'amber',
    sortOrder: 1,
    isDefault: false,
    isSystem: false,
    isWon: false,
    isLost: false,
  },
  {
    slug: 'qualified',
    label: 'Qualified',
    color: 'violet',
    sortOrder: 2,
    isDefault: false,
    isSystem: false,
    isWon: false,
    isLost: false,
  },
  {
    slug: 'proposal',
    label: 'Proposal',
    color: 'brand',
    sortOrder: 3,
    isDefault: false,
    isSystem: false,
    isWon: false,
    isLost: false,
  },
  {
    slug: 'negotiation',
    label: 'Negotiation',
    color: 'gray',
    sortOrder: 4,
    isDefault: false,
    isSystem: false,
    isWon: false,
    isLost: false,
  },
  {
    slug: 'won',
    label: 'Won',
    color: 'green',
    sortOrder: 5,
    isDefault: false,
    isSystem: true,
    isWon: true,
    isLost: false,
  },
  {
    slug: 'lost',
    label: 'Lost',
    color: 'red',
    sortOrder: 6,
    isDefault: false,
    isSystem: true,
    isWon: false,
    isLost: true,
  },
] as const;

@Injectable()
export class CrmPipelineStageService {
  constructor(private readonly prisma: PrismaService) {}

  async ensureDefaults(tenantId: string) {
    const count = await this.prisma.crmPipelineStage.count({
      where: { tenantId },
    });

    if (count > 0) {
      return;
    }

    await this.prisma.crmPipelineStage.createMany({
      data: DEFAULT_CRM_PIPELINE_STAGES.map((stage) => ({
        tenantId,
        ...stage,
      })),
    });
  }

  async list(
    tenantId: string,
    query: { page: number; limit: number; search?: string },
  ): Promise<PaginatedResult<CrmPipelineStageSummary>> {
    await this.ensureDefaults(tenantId);

    const where = {
      tenantId,
      ...(query.search
        ? {
            OR: [
              {
                label: { contains: query.search, mode: 'insensitive' as const },
              },
              {
                slug: { contains: query.search, mode: 'insensitive' as const },
              },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.crmPipelineStage.count({ where }),
      this.prisma.crmPipelineStage.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ sortOrder: 'asc' }, { label: 'asc' }],
      }),
    ]);

    const counts = await this.prisma.crmLead.groupBy({
      by: ['pipelineStageId'],
      where: { tenantId, deletedAt: null },
      _count: { pipelineStageId: true },
    });
    const countMap = new Map(
      counts.map((row) => [row.pipelineStageId, row._count.pipelineStageId]),
    );

    return {
      data: rows.map((row) => this.toSummary(row, countMap.get(row.id) ?? 0)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async listAll(tenantId: string) {
    await this.ensureDefaults(tenantId);
    const rows = await this.prisma.crmPipelineStage.findMany({
      where: { tenantId },
      orderBy: [{ sortOrder: 'asc' }, { label: 'asc' }],
    });

    const counts = await this.prisma.crmLead.groupBy({
      by: ['pipelineStageId'],
      where: { tenantId, deletedAt: null },
      _count: { pipelineStageId: true },
    });
    const countMap = new Map(
      counts.map((row) => [row.pipelineStageId, row._count.pipelineStageId]),
    );

    return rows.map((row) => this.toSummary(row, countMap.get(row.id) ?? 0));
  }

  async create(tenantId: string, input: CreateCrmPipelineStageInput) {
    await this.ensureDefaults(tenantId);

    const slug = await this.generateUniqueSlug(tenantId, input.label);

    if (input.isDefault) {
      await this.prisma.crmPipelineStage.updateMany({
        where: { tenantId, isDefault: true },
        data: { isDefault: false },
      });
    }

    const created = await this.prisma.crmPipelineStage.create({
      data: {
        tenantId,
        slug,
        label: input.label.trim(),
        color: input.color ?? 'gray',
        sortOrder: input.sortOrder ?? 0,
        isDefault: input.isDefault ?? false,
      },
    });

    return this.toSummary(created, 0);
  }

  async update(
    tenantId: string,
    id: string,
    input: UpdateCrmPipelineStageInput,
  ) {
    const stage = await this.requireStage(tenantId, id);

    if (input.isDefault) {
      await this.prisma.crmPipelineStage.updateMany({
        where: { tenantId, isDefault: true, NOT: { id } },
        data: { isDefault: false },
      });
    }

    const updated = await this.prisma.crmPipelineStage.update({
      where: { id },
      data: {
        label: input.label?.trim(),
        color: input.color,
        sortOrder: input.sortOrder,
        isDefault: input.isDefault,
      },
    });

    const leadCount = await this.prisma.crmLead.count({
      where: { tenantId, pipelineStageId: stage.id, deletedAt: null },
    });

    return this.toSummary(updated, leadCount);
  }

  async remove(tenantId: string, id: string) {
    const stage = await this.requireStage(tenantId, id);

    if (stage.isSystem) {
      throw new BadRequestException('System pipeline stages cannot be deleted');
    }

    const leadCount = await this.prisma.crmLead.count({
      where: { tenantId, pipelineStageId: stage.id, deletedAt: null },
    });

    if (leadCount > 0) {
      throw new BadRequestException(
        'Cannot delete a stage that has active leads',
      );
    }

    await this.prisma.crmPipelineStage.delete({ where: { id } });
    return { message: 'Pipeline stage deleted' };
  }

  async resolveStageId(tenantId: string, stageId?: string) {
    await this.ensureDefaults(tenantId);

    if (stageId) {
      const stage = await this.prisma.crmPipelineStage.findFirst({
        where: { tenantId, id: stageId },
      });
      if (!stage) {
        throw new BadRequestException('Invalid pipeline stage');
      }
      return stage.id;
    }

    const defaultStage = await this.prisma.crmPipelineStage.findFirst({
      where: { tenantId, isDefault: true },
    });

    if (!defaultStage) {
      throw new BadRequestException('No default pipeline stage configured');
    }

    return defaultStage.id;
  }

  private async generateUniqueSlug(tenantId: string, label: string) {
    const base =
      label
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '') || 'stage';

    let slug = base;
    let counter = 1;

    while (
      await this.prisma.crmPipelineStage.findFirst({
        where: { tenantId, slug },
      })
    ) {
      counter += 1;
      slug = `${base}_${counter}`;
    }

    return slug;
  }

  private async requireStage(tenantId: string, id: string) {
    const stage = await this.prisma.crmPipelineStage.findFirst({
      where: { id, tenantId },
    });

    if (!stage) {
      throw new NotFoundException('Pipeline stage not found');
    }

    return stage;
  }

  private toSummary(
    row: {
      id: string;
      slug: string;
      label: string;
      color: string;
      sortOrder: number;
      isDefault: boolean;
      isSystem: boolean;
      isWon: boolean;
      isLost: boolean;
      createdAt: Date;
    },
    leadCount: number,
  ): CrmPipelineStageSummary {
    return {
      id: row.id,
      slug: row.slug,
      label: row.label,
      color: row.color,
      sortOrder: row.sortOrder,
      isDefault: row.isDefault,
      isSystem: row.isSystem,
      isWon: row.isWon,
      isLost: row.isLost,
      leadCount,
      createdAt: row.createdAt.toISOString(),
    };
  }
}
