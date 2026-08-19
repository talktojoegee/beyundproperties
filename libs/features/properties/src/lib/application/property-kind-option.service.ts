import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PROPERTY_KIND_OPTIONS } from '@saas/constants';
import { PrismaService } from '@saas/database';
import { PaginatedResult } from '@saas/domain-property';
import {
  CreatePropertyKindOptionInput,
  UpdatePropertyKindOptionInput,
} from '@saas/validation';

export interface PropertyKindOptionSummary {
  id: string;
  slug: string;
  label: string;
  description: string | null;
  sortOrder: number;
  isSystem: boolean;
  isActive: boolean;
  propertyCount: number;
  createdAt: string;
}

const DEFAULT_KINDS = PROPERTY_KIND_OPTIONS.map((kind, index) => ({
  slug: kind.value,
  label: kind.label,
  description: kind.description,
  sortOrder: index,
  isSystem: true,
}));

@Injectable()
export class PropertyKindOptionService {
  constructor(private readonly prisma: PrismaService) {}

  private normalizeLabel(label: string): string {
    return label.trim().replace(/\s+/g, ' ');
  }

  private async assertUniqueLabel(
    tenantId: string,
    label: string,
    excludeId?: string,
  ) {
    const normalized = this.normalizeLabel(label);
    const existing = await this.prisma.propertyKindOption.findFirst({
      where: {
        tenantId,
        label: { equals: normalized, mode: 'insensitive' },
        ...(excludeId ? { NOT: { id: excludeId } } : {}),
      },
      select: { id: true },
    });

    if (existing) {
      throw new BadRequestException(
        'A property type with this label already exists',
      );
    }
  }

  async ensureDefaults(tenantId: string) {
    const count = await this.prisma.propertyKindOption.count({
      where: { tenantId },
    });
    if (count > 0) {
      return;
    }
    await this.prisma.propertyKindOption.createMany({
      data: DEFAULT_KINDS.map((kind) => ({
        tenantId,
        slug: kind.slug,
        label: kind.label,
        description: kind.description,
        sortOrder: kind.sortOrder,
        isSystem: kind.isSystem,
      })),
    });
  }

  async list(
    tenantId: string,
    query: { page: number; limit: number; search?: string },
  ): Promise<PaginatedResult<PropertyKindOptionSummary>> {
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
              {
                description: {
                  contains: query.search,
                  mode: 'insensitive' as const,
                },
              },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.propertyKindOption.count({ where }),
      this.prisma.propertyKindOption.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ sortOrder: 'asc' }, { label: 'asc' }],
      }),
    ]);

    const counts = await this.prisma.property.groupBy({
      by: ['kind'],
      where: { tenantId, deletedAt: null, kind: { not: null } },
      _count: { kind: true },
    });
    const countMap = new Map(
      counts.map((row) => [row.kind!, row._count.kind]),
    );

    return {
      data: rows.map((row) => this.toSummary(row, countMap.get(row.slug) ?? 0)),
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
    const rows = await this.prisma.propertyKindOption.findMany({
      where: { tenantId, isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { label: 'asc' }],
    });
    return rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      label: row.label,
      description: row.description,
      sortOrder: row.sortOrder,
      isSystem: row.isSystem,
      isActive: row.isActive,
    }));
  }

  async create(tenantId: string, input: CreatePropertyKindOptionInput) {
    await this.ensureDefaults(tenantId);
    await this.assertUniqueLabel(tenantId, input.label);
    const slug = await this.generateUniqueSlug(tenantId, input.label);
    const created = await this.prisma.propertyKindOption.create({
      data: {
        tenantId,
        slug,
        label: this.normalizeLabel(input.label),
        description: input.description?.trim() || null,
        sortOrder: input.sortOrder ?? 0,
        isActive: input.isActive ?? true,
      },
    });
    return this.toSummary(created, 0);
  }

  async update(
    tenantId: string,
    id: string,
    input: UpdatePropertyKindOptionInput,
  ) {
    const existing = await this.requireKind(tenantId, id);
    if (input.label) {
      await this.assertUniqueLabel(tenantId, input.label, id);
    }
    const updated = await this.prisma.propertyKindOption.update({
      where: { id },
      data: {
        label: input.label ? this.normalizeLabel(input.label) : undefined,
        description:
          input.description === undefined
            ? undefined
            : input.description?.trim() || null,
        sortOrder: input.sortOrder,
        isActive: input.isActive,
      },
    });
    const propertyCount = await this.prisma.property.count({
      where: { tenantId, kind: existing.slug, deletedAt: null },
    });
    return this.toSummary(updated, propertyCount);
  }

  async remove(tenantId: string, id: string) {
    const kind = await this.requireKind(tenantId, id);
    if (kind.isSystem) {
      throw new BadRequestException('System property types cannot be deleted');
    }
    const propertyCount = await this.prisma.property.count({
      where: { tenantId, kind: kind.slug, deletedAt: null },
    });
    if (propertyCount > 0) {
      throw new BadRequestException(
        'Cannot delete a property type assigned to properties',
      );
    }
    await this.prisma.propertyKindOption.delete({ where: { id } });
    return { message: 'Property type deleted' };
  }

  private async generateUniqueSlug(tenantId: string, label: string) {
    const base =
      label
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '') || 'type';
    let slug = base;
    let counter = 1;
    while (
      await this.prisma.propertyKindOption.findFirst({
        where: { tenantId, slug },
      })
    ) {
      counter += 1;
      slug = `${base}_${counter}`;
    }
    return slug;
  }

  private async requireKind(tenantId: string, id: string) {
    const kind = await this.prisma.propertyKindOption.findFirst({
      where: { id, tenantId },
    });
    if (!kind) {
      throw new NotFoundException('Property type not found');
    }
    return kind;
  }

  private toSummary(
    row: {
      id: string;
      slug: string;
      label: string;
      description: string | null;
      sortOrder: number;
      isSystem: boolean;
      isActive: boolean;
      createdAt: Date;
    },
    propertyCount: number,
  ): PropertyKindOptionSummary {
    return {
      id: row.id,
      slug: row.slug,
      label: row.label,
      description: row.description,
      sortOrder: row.sortOrder,
      isSystem: row.isSystem,
      isActive: row.isActive,
      propertyCount,
      createdAt: row.createdAt.toISOString(),
    };
  }
}
