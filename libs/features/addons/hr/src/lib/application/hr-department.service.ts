import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@saas/database';
import { PaginatedResult } from '@saas/domain-property';
import {
  CreateHrDepartmentInput,
  UpdateHrDepartmentInput,
} from '@saas/validation';

@Injectable()
export class HrDepartmentService {
  constructor(private readonly prisma: PrismaService) {}

  async list(
    tenantId: string,
    query: { page: number; limit: number; search?: string; isActive?: boolean },
  ): Promise<PaginatedResult<ReturnType<typeof this.toDto>>> {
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
      this.prisma.hrDepartment.count({ where }),
      this.prisma.hrDepartment.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ name: 'asc' }],
        include: {
          parent: { select: { name: true } },
          _count: {
            select: { employees: { where: { deletedAt: null } } },
          },
        },
      }),
    ]);

    return {
      data: rows.map((row) =>
        this.toDto(row, row.parent?.name ?? null, row._count.employees),
      ),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async listAll(tenantId: string) {
    const rows = await this.prisma.hrDepartment.findMany({
      where: { tenantId, deletedAt: null, isActive: true },
      orderBy: [{ name: 'asc' }],
      include: {
        parent: { select: { name: true } },
        _count: {
          select: { employees: { where: { deletedAt: null } } },
        },
      },
    });

    return rows.map((row) =>
      this.toDto(row, row.parent?.name ?? null, row._count.employees),
    );
  }

  async getById(tenantId: string, id: string) {
    const department = await this.requireDepartment(tenantId, id);
    const employeeCount = await this.prisma.hrEmployee.count({
      where: { tenantId, departmentId: id, deletedAt: null },
    });
    const parent = department.parentId
      ? await this.prisma.hrDepartment.findFirst({
          where: { id: department.parentId, tenantId, deletedAt: null },
          select: { name: true },
        })
      : null;

    return this.toDto(department, parent?.name ?? null, employeeCount);
  }

  async create(tenantId: string, input: CreateHrDepartmentInput) {
    if (input.parentId) {
      await this.requireDepartment(tenantId, input.parentId);
    }

    const slug = await this.resolveUniqueSlug(tenantId, input.name);

    const created = await this.prisma.hrDepartment.create({
      data: {
        tenantId,
        name: input.name.trim(),
        slug,
        description: input.description?.trim() || null,
        parentId: input.parentId ?? null,
        isActive: input.isActive ?? true,
      },
    });

    return this.toDto(created, null, 0);
  }

  async update(tenantId: string, id: string, input: UpdateHrDepartmentInput) {
    const existing = await this.requireDepartment(tenantId, id);

    if (input.parentId) {
      if (input.parentId === id) {
        throw new BadRequestException('A department cannot be its own parent');
      }
      await this.requireDepartment(tenantId, input.parentId);
    }

    if (input.isActive === false) {
      const activeEmployees = await this.prisma.hrEmployee.count({
        where: {
          tenantId,
          departmentId: id,
          deletedAt: null,
          status: 'active',
        },
      });
      if (activeEmployees > 0) {
        throw new BadRequestException(
          'Cannot deactivate a department with active employees',
        );
      }
    }

    const updated = await this.prisma.hrDepartment.update({
      where: { id },
      data: {
        name: input.name?.trim(),
        slug: input.name
          ? await this.resolveUniqueSlug(tenantId, input.name, id)
          : undefined,
        description:
          input.description === undefined
            ? undefined
            : input.description?.trim() || null,
        parentId:
          input.parentId === undefined ? undefined : (input.parentId ?? null),
        isActive: input.isActive,
      },
    });

    const employeeCount = await this.prisma.hrEmployee.count({
      where: { tenantId, departmentId: id, deletedAt: null },
    });
    const parent = updated.parentId
      ? await this.prisma.hrDepartment.findFirst({
          where: { id: updated.parentId, tenantId, deletedAt: null },
          select: { name: true },
        })
      : null;

    return this.toDto(updated, parent?.name ?? null, employeeCount);
  }

  async remove(tenantId: string, id: string) {
    await this.requireDepartment(tenantId, id);

    const employeeCount = await this.prisma.hrEmployee.count({
      where: { tenantId, departmentId: id, deletedAt: null },
    });
    if (employeeCount > 0) {
      throw new BadRequestException(
        'Department has employees assigned and cannot be deleted',
      );
    }

    const childCount = await this.prisma.hrDepartment.count({
      where: { tenantId, parentId: id, deletedAt: null },
    });
    if (childCount > 0) {
      throw new BadRequestException(
        'Department has sub-departments and cannot be deleted',
      );
    }

    await this.prisma.hrDepartment.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });

    return { message: 'Department deleted' };
  }

  private async requireDepartment(tenantId: string, id: string) {
    const department = await this.prisma.hrDepartment.findFirst({
      where: { id, tenantId, deletedAt: null },
    });
    if (!department) {
      throw new NotFoundException('Department not found');
    }
    return department;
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
    const base = this.slugify(name) || 'department';
    let slug = base;
    let suffix = 2;

    while (true) {
      const existing = await this.prisma.hrDepartment.findFirst({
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

  private toDto(
    row: {
      id: string;
      name: string;
      slug: string;
      description: string | null;
      parentId: string | null;
      isActive: boolean;
      createdAt: Date;
      updatedAt: Date;
    },
    parentName: string | null,
    employeeCount: number,
  ) {
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      description: row.description,
      parentId: row.parentId,
      parentName,
      isActive: row.isActive,
      employeeCount,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }
}
