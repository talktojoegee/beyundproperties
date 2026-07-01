import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@saas/database';
import { PaginatedResult } from '@saas/domain-property';
import {
  CreatePropertyStatusOptionInput,
  UpdatePropertyStatusOptionInput,
} from '@saas/validation';

export interface PropertyStatusOptionSummary {
  id: string;
  slug: string;
  label: string;
  color: string;
  sortOrder: number;
  isDefault: boolean;
  isSystem: boolean;
  propertyCount: number;
  createdAt: string;
}

export const DEFAULT_PROPERTY_STATUSES = [
  {
    slug: 'active',
    label: 'Active',
    color: 'green',
    sortOrder: 0,
    isDefault: true,
    isSystem: true,
  },
  {
    slug: 'inactive',
    label: 'Inactive',
    color: 'gray',
    sortOrder: 1,
    isDefault: false,
    isSystem: false,
  },
  {
    slug: 'under_transaction',
    label: 'Under Transaction',
    color: 'amber',
    sortOrder: 2,
    isDefault: false,
    isSystem: false,
  },
  {
    slug: 'sold',
    label: 'Sold',
    color: 'blue',
    sortOrder: 3,
    isDefault: false,
    isSystem: false,
  },
  {
    slug: 'rented',
    label: 'Rented',
    color: 'violet',
    sortOrder: 4,
    isDefault: false,
    isSystem: false,
  },
  {
    slug: 'closed',
    label: 'Closed',
    color: 'gray',
    sortOrder: 5,
    isDefault: false,
    isSystem: false,
  },
  {
    slug: 'archived',
    label: 'Archived',
    color: 'red',
    sortOrder: 6,
    isDefault: false,
    isSystem: true,
  },
] as const;

@Injectable()
export class PropertyStatusOptionService {
  constructor(private readonly prisma: PrismaService) {}

  async ensureDefaults(tenantId: string) {
    const count = await this.prisma.propertyStatusOption.count({
      where: { tenantId },
    });

    if (count > 0) {
      return;
    }

    await this.prisma.propertyStatusOption.createMany({
      data: DEFAULT_PROPERTY_STATUSES.map((status) => ({
        tenantId,
        slug: status.slug,
        label: status.label,
        color: status.color,
        sortOrder: status.sortOrder,
        isDefault: status.isDefault,
        isSystem: status.isSystem,
      })),
    });
  }

  async list(
    tenantId: string,
    query: { page: number; limit: number; search?: string },
  ): Promise<PaginatedResult<PropertyStatusOptionSummary>> {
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
      this.prisma.propertyStatusOption.count({ where }),
      this.prisma.propertyStatusOption.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ sortOrder: 'asc' }, { label: 'asc' }],
      }),
    ]);

    const counts = await this.prisma.property.groupBy({
      by: ['status'],
      where: { tenantId, deletedAt: null },
      _count: { status: true },
    });
    const countMap = new Map(
      counts.map((row) => [row.status, row._count.status]),
    );

    return {
      data: rows.map((row) => ({
        id: row.id,
        slug: row.slug,
        label: row.label,
        color: row.color,
        sortOrder: row.sortOrder,
        isDefault: row.isDefault,
        isSystem: row.isSystem,
        propertyCount: countMap.get(row.slug) ?? 0,
        createdAt: row.createdAt.toISOString(),
      })),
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
    const rows = await this.prisma.propertyStatusOption.findMany({
      where: { tenantId },
      orderBy: [{ sortOrder: 'asc' }, { label: 'asc' }],
    });

    return rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      label: row.label,
      color: row.color,
      sortOrder: row.sortOrder,
      isDefault: row.isDefault,
      isSystem: row.isSystem,
    }));
  }

  async create(tenantId: string, input: CreatePropertyStatusOptionInput) {
    await this.ensureDefaults(tenantId);

    const slug = await this.generateUniqueSlug(tenantId, input.label);

    if (input.isDefault) {
      await this.prisma.propertyStatusOption.updateMany({
        where: { tenantId, isDefault: true },
        data: { isDefault: false },
      });
    }

    const created = await this.prisma.propertyStatusOption.create({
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
    input: UpdatePropertyStatusOptionInput,
  ) {
    const status = await this.requireStatus(tenantId, id);

    if (input.isDefault) {
      await this.prisma.propertyStatusOption.updateMany({
        where: { tenantId, isDefault: true, NOT: { id } },
        data: { isDefault: false },
      });
    }

    const updated = await this.prisma.propertyStatusOption.update({
      where: { id },
      data: {
        label: input.label?.trim(),
        color: input.color,
        sortOrder: input.sortOrder,
        isDefault: input.isDefault,
      },
    });

    const propertyCount = await this.prisma.property.count({
      where: { tenantId, status: status.slug, deletedAt: null },
    });

    return this.toSummary(updated, propertyCount);
  }

  async remove(tenantId: string, id: string) {
    const status = await this.requireStatus(tenantId, id);

    if (status.isSystem) {
      throw new BadRequestException('System statuses cannot be deleted');
    }

    const propertyCount = await this.prisma.property.count({
      where: { tenantId, status: status.slug, deletedAt: null },
    });

    if (propertyCount > 0) {
      throw new BadRequestException(
        'Cannot delete a status that is assigned to properties',
      );
    }

    await this.prisma.propertyStatusOption.delete({ where: { id } });
    return { message: 'Status deleted' };
  }

  async resolveStatusSlug(tenantId: string, status?: string) {
    await this.ensureDefaults(tenantId);

    if (!status) {
      const defaultStatus = await this.prisma.propertyStatusOption.findFirst({
        where: { tenantId, isDefault: true },
      });
      return defaultStatus?.slug ?? 'active';
    }

    const match = await this.prisma.propertyStatusOption.findFirst({
      where: { tenantId, slug: status },
    });

    if (!match) {
      throw new BadRequestException('Invalid property status');
    }

    return match.slug;
  }

  private async generateUniqueSlug(tenantId: string, label: string) {
    const base =
      label
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '') || 'status';

    let slug = base;
    let counter = 1;

    while (
      await this.prisma.propertyStatusOption.findFirst({
        where: { tenantId, slug },
      })
    ) {
      counter += 1;
      slug = `${base}_${counter}`;
    }

    return slug;
  }

  private async requireStatus(tenantId: string, id: string) {
    const status = await this.prisma.propertyStatusOption.findFirst({
      where: { id, tenantId },
    });

    if (!status) {
      throw new NotFoundException('Property status not found');
    }

    return status;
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
      createdAt: Date;
    },
    propertyCount: number,
  ): PropertyStatusOptionSummary {
    return {
      id: row.id,
      slug: row.slug,
      label: row.label,
      color: row.color,
      sortOrder: row.sortOrder,
      isDefault: row.isDefault,
      isSystem: row.isSystem,
      propertyCount,
      createdAt: row.createdAt.toISOString(),
    };
  }
}
