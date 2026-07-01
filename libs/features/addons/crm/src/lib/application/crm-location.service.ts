import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@saas/database';
import { PaginatedResult } from '@saas/domain-property';
import {
  CreateCrmLocationInput,
  UpdateCrmLocationInput,
} from '@saas/validation';
import { CrmDefaultsService } from './crm-defaults.service';

@Injectable()
export class CrmLocationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly defaults: CrmDefaultsService,
  ) {}

  async list(
    tenantId: string,
    query: { page: number; limit: number; search?: string; isActive?: boolean },
  ): Promise<PaginatedResult<ReturnType<typeof this.toDto>>> {
    await this.defaults.ensureDefaultLocation(tenantId);

    const where = {
      tenantId,
      deletedAt: null,
      ...(query.isActive !== undefined ? { isActive: query.isActive } : {}),
      ...(query.search
        ? {
            OR: [
              {
                name: { contains: query.search, mode: 'insensitive' as const },
              },
              {
                code: { contains: query.search, mode: 'insensitive' as const },
              },
              {
                city: { contains: query.search, mode: 'insensitive' as const },
              },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.crmLocation.count({ where }),
      this.prisma.crmLocation.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ isDefault: 'desc' }, { name: 'asc' }],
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

  async getById(tenantId: string, id: string) {
    const location = await this.requireLocation(tenantId, id);
    return this.toDto(location);
  }

  async create(tenantId: string, input: CreateCrmLocationInput) {
    await this.defaults.ensureDefaultLocation(tenantId);
    const slug = await this.resolveUniqueSlug(tenantId, input.name);

    if (input.isDefault) {
      await this.clearDefaultLocation(tenantId);
    }

    const created = await this.prisma.crmLocation.create({
      data: {
        tenantId,
        name: input.name.trim(),
        slug,
        code: input.code?.trim() || null,
        addressLine1: input.addressLine1?.trim() || null,
        addressLine2: input.addressLine2?.trim() || null,
        city: input.city?.trim() || null,
        state: input.state?.trim() || null,
        country: input.country?.trim() || null,
        postalCode: input.postalCode?.trim() || null,
        phone: input.phone?.trim() || null,
        email: input.email?.trim() || null,
        isDefault: input.isDefault ?? false,
        isActive: input.isActive ?? true,
      },
    });

    return this.toDto(created);
  }

  async update(tenantId: string, id: string, input: UpdateCrmLocationInput) {
    const existing = await this.requireLocation(tenantId, id);

    if (input.isDefault) {
      await this.clearDefaultLocation(tenantId, id);
    }

    if (input.isActive === false && existing.isDefault) {
      throw new BadRequestException(
        'The default location cannot be deactivated',
      );
    }

    const updated = await this.prisma.crmLocation.update({
      where: { id },
      data: {
        name: input.name?.trim(),
        slug: input.name
          ? await this.resolveUniqueSlug(tenantId, input.name, id)
          : undefined,
        code: input.code === undefined ? undefined : input.code?.trim() || null,
        addressLine1:
          input.addressLine1 === undefined
            ? undefined
            : input.addressLine1?.trim() || null,
        addressLine2:
          input.addressLine2 === undefined
            ? undefined
            : input.addressLine2?.trim() || null,
        city: input.city === undefined ? undefined : input.city?.trim() || null,
        state:
          input.state === undefined ? undefined : input.state?.trim() || null,
        country:
          input.country === undefined
            ? undefined
            : input.country?.trim() || null,
        postalCode:
          input.postalCode === undefined
            ? undefined
            : input.postalCode?.trim() || null,
        phone:
          input.phone === undefined ? undefined : input.phone?.trim() || null,
        email:
          input.email === undefined ? undefined : input.email?.trim() || null,
        isDefault: input.isDefault,
        isActive: input.isActive,
      },
    });

    return this.toDto(updated);
  }

  async remove(tenantId: string, id: string) {
    const location = await this.requireLocation(tenantId, id);
    if (location.isDefault) {
      throw new BadRequestException('The default location cannot be deleted');
    }

    const invoiceCount = await this.prisma.crmInvoice.count({
      where: { tenantId, locationId: id, deletedAt: null },
    });
    if (invoiceCount > 0) {
      throw new BadRequestException(
        'Location has invoices linked to it and cannot be deleted',
      );
    }

    await this.prisma.crmLocation.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });

    return { message: 'Location deleted' };
  }

  private async requireLocation(tenantId: string, id: string) {
    const location = await this.prisma.crmLocation.findFirst({
      where: { id, tenantId, deletedAt: null },
    });
    if (!location) {
      throw new NotFoundException('Location not found');
    }
    return location;
  }

  private async clearDefaultLocation(tenantId: string, exceptId?: string) {
    await this.prisma.crmLocation.updateMany({
      where: {
        tenantId,
        deletedAt: null,
        ...(exceptId ? { id: { not: exceptId } } : {}),
      },
      data: { isDefault: false },
    });
  }

  private slugify(value: string) {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 100);
  }

  private async resolveUniqueSlug(
    tenantId: string,
    name: string,
    excludeId?: string,
  ) {
    const base = this.slugify(name) || 'location';
    let slug = base;
    let suffix = 2;

    while (true) {
      const existing = await this.prisma.crmLocation.findFirst({
        where: {
          tenantId,
          slug,
          deletedAt: null,
          ...(excludeId ? { id: { not: excludeId } } : {}),
        },
      });
      if (!existing) {
        return slug;
      }
      slug = `${base}-${suffix}`;
      suffix += 1;
    }
  }

  private toDto(row: {
    id: string;
    name: string;
    slug: string;
    code: string | null;
    addressLine1: string | null;
    addressLine2: string | null;
    city: string | null;
    state: string | null;
    country: string | null;
    postalCode: string | null;
    phone: string | null;
    email: string | null;
    isDefault: boolean;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      code: row.code,
      addressLine1: row.addressLine1,
      addressLine2: row.addressLine2,
      city: row.city,
      state: row.state,
      country: row.country,
      postalCode: row.postalCode,
      phone: row.phone,
      email: row.email,
      isDefault: row.isDefault,
      isActive: row.isActive,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }
}
