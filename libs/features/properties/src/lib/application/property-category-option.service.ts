import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PROPERTY_CATEGORY_OPTIONS } from '@saas/constants';
import { PrismaService } from '@saas/database';
import { PaginatedResult } from '@saas/domain-property';
import {
  CreatePropertyCategoryOptionInput,
  UpdatePropertyCategoryOptionInput,
} from '@saas/validation';

export interface PropertyCategoryOptionSummary {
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

const DEFAULT_CATEGORIES = PROPERTY_CATEGORY_OPTIONS.map(
  (category, index) => ({
    slug: category.value,
    label: category.label,
    description: null as string | null,
    sortOrder: index,
    isSystem: true,
  }),
);

@Injectable()
export class PropertyCategoryOptionService {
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
    const existing = await this.prisma.propertyCategoryOption.findFirst({
      where: {
        tenantId,
        label: { equals: normalized, mode: 'insensitive' },
        ...(excludeId ? { NOT: { id: excludeId } } : {}),
      },
      select: { id: true },
    });

    if (existing) {
      throw new BadRequestException(
        'A property category with this label already exists',
      );
    }
  }

  async ensureDefaults(tenantId: string) {
    const count = await this.prisma.propertyCategoryOption.count({
      where: { tenantId },
    });
    if (count > 0) {
      return;
    }
    await this.prisma.propertyCategoryOption.createMany({
      data: DEFAULT_CATEGORIES.map((category) => ({
        tenantId,
        slug: category.slug,
        label: category.label,
        description: category.description,
        sortOrder: category.sortOrder,
        isSystem: category.isSystem,
      })),
    });
  }

  async list(
    tenantId: string,
    query: { page: number; limit: number; search?: string },
  ): Promise<PaginatedResult<PropertyCategoryOptionSummary>> {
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
      this.prisma.propertyCategoryOption.count({ where }),
      this.prisma.propertyCategoryOption.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ sortOrder: 'asc' }, { label: 'asc' }],
      }),
    ]);

    const counts = await this.prisma.property.groupBy({
      by: ['category'],
      where: { tenantId, deletedAt: null, category: { not: null } },
      _count: { category: true },
    });
    const countMap = new Map(
      counts.map((row) => [row.category!, row._count.category]),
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
    const rows = await this.prisma.propertyCategoryOption.findMany({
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

  async create(tenantId: string, input: CreatePropertyCategoryOptionInput) {
    await this.ensureDefaults(tenantId);
    await this.assertUniqueLabel(tenantId, input.label);
    const slug = await this.generateUniqueSlug(tenantId, input.label);
    const created = await this.prisma.propertyCategoryOption.create({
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
    input: UpdatePropertyCategoryOptionInput,
  ) {
    const existing = await this.requireCategory(tenantId, id);
    if (input.label) {
      await this.assertUniqueLabel(tenantId, input.label, id);
    }
    const updated = await this.prisma.propertyCategoryOption.update({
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
      where: { tenantId, category: existing.slug, deletedAt: null },
    });
    return this.toSummary(updated, propertyCount);
  }

  async remove(tenantId: string, id: string) {
    const category = await this.requireCategory(tenantId, id);
    if (category.isSystem) {
      throw new BadRequestException(
        'System property categories cannot be deleted',
      );
    }
    const propertyCount = await this.prisma.property.count({
      where: { tenantId, category: category.slug, deletedAt: null },
    });
    if (propertyCount > 0) {
      throw new BadRequestException(
        'Cannot delete a category assigned to properties',
      );
    }
    await this.prisma.propertyCategoryOption.delete({ where: { id } });
    return { message: 'Property category deleted' };
  }

  private async generateUniqueSlug(tenantId: string, label: string) {
    const base =
      label
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '') || 'category';
    let slug = base;
    let counter = 1;
    while (
      await this.prisma.propertyCategoryOption.findFirst({
        where: { tenantId, slug },
      })
    ) {
      counter += 1;
      slug = `${base}_${counter}`;
    }
    return slug;
  }

  private async requireCategory(tenantId: string, id: string) {
    const category = await this.prisma.propertyCategoryOption.findFirst({
      where: { id, tenantId },
    });
    if (!category) {
      throw new NotFoundException('Property category not found');
    }
    return category;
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
  ): PropertyCategoryOptionSummary {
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
