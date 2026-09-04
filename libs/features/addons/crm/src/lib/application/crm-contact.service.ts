import { Injectable, NotFoundException } from '@nestjs/common';
import { ObjectStorageService, PrismaService } from '@saas/database';
import { PaginatedResult } from '@saas/domain-property';
import {
  BulkImportCrmContactRowInput,
  CreateCrmContactInput,
  UpdateCrmContactInput,
  bulkImportCrmContactRowSchema,
} from '@saas/validation';

@Injectable()
export class CrmContactService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly objectStorage: ObjectStorageService,
  ) {}

  async list(
    tenantId: string,
    query: { page: number; limit: number; search?: string; type?: string },
  ): Promise<PaginatedResult<ReturnType<typeof this.toDto>>> {
    const where = {
      tenantId,
      deletedAt: null,
      ...(query.type ? { type: query.type as never } : {}),
      ...(query.search
        ? {
            OR: [
              {
                firstName: {
                  contains: query.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                lastName: {
                  contains: query.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                email: { contains: query.search, mode: 'insensitive' as const },
              },
              {
                company: {
                  contains: query.search,
                  mode: 'insensitive' as const,
                },
              },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.crmContact.count({ where }),
      this.prisma.crmContact.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ updatedAt: 'desc' }],
        include: {
          _count: { select: { leads: { where: { deletedAt: null } } } },
        },
      }),
    ]);

    return {
      data: rows.map((row) => this.toDto(row, row._count.leads)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async getStats(tenantId: string) {
    const [totalContacts, byType, withLeads, withCompany] = await Promise.all([
      this.prisma.crmContact.count({
        where: { tenantId, deletedAt: null },
      }),
      this.prisma.crmContact.groupBy({
        by: ['type'],
        where: { tenantId, deletedAt: null },
        _count: { _all: true },
      }),
      this.prisma.crmContact.count({
        where: {
          tenantId,
          deletedAt: null,
          leads: { some: { deletedAt: null } },
        },
      }),
      this.prisma.crmContact.count({
        where: {
          tenantId,
          deletedAt: null,
          company: { not: null },
          NOT: { company: '' },
        },
      }),
    ]);

    const typeCounts = Object.fromEntries(
      byType.map((group) => [group.type, group._count._all]),
    ) as Record<string, number>;

    return {
      totalContacts,
      clientCount: typeCounts.client ?? 0,
      leadCount: typeCounts.lead ?? 0,
      vendorCount: typeCounts.vendor ?? 0,
      otherCount: typeCounts.other ?? 0,
      withLeads,
      withCompany,
    };
  }

  async getById(tenantId: string, id: string) {
    const contact = await this.requireContact(tenantId, id);
    const leadCount = await this.prisma.crmLead.count({
      where: { tenantId, contactId: id, deletedAt: null },
    });
    return this.toDto(contact, leadCount);
  }

  async create(tenantId: string, input: CreateCrmContactInput) {
    const created = await this.prisma.crmContact.create({
      data: {
        tenantId,
        firstName: input.firstName.trim(),
        lastName: input.lastName.trim(),
        email: input.email?.trim() || null,
        phone: input.phone?.trim() || null,
        company: input.company?.trim() || null,
        type: input.type ?? 'lead',
        notes: input.notes?.trim() || null,
        meansOfIdentification: input.meansOfIdentification ?? null,
        idNumber: input.idNumber?.trim() || null,
      },
    });

    return this.toDto(created, 0);
  }

  async bulkImport(tenantId: string, rows: BulkImportCrmContactRowInput[]) {
    const failed: Array<{ index: number; errors: string[] }> = [];
    let created = 0;

    for (let index = 0; index < rows.length; index += 1) {
      const parsed = bulkImportCrmContactRowSchema.safeParse(rows[index]);
      if (!parsed.success) {
        failed.push({
          index,
          errors: parsed.error.issues.map((issue) => issue.message),
        });
        continue;
      }

      try {
        await this.create(tenantId, parsed.data);
        created += 1;
      } catch (error) {
        failed.push({
          index,
          errors: [
            error instanceof Error ? error.message : 'Failed to create contact',
          ],
        });
      }
    }

    return { created, failed };
  }

  async update(tenantId: string, id: string, input: UpdateCrmContactInput) {
    await this.requireContact(tenantId, id);

    const updated = await this.prisma.crmContact.update({
      where: { id },
      data: {
        firstName: input.firstName?.trim(),
        lastName: input.lastName?.trim(),
        email:
          input.email === undefined ? undefined : input.email?.trim() || null,
        phone:
          input.phone === undefined ? undefined : input.phone?.trim() || null,
        company:
          input.company === undefined
            ? undefined
            : input.company?.trim() || null,
        type: input.type,
        notes:
          input.notes === undefined ? undefined : input.notes?.trim() || null,
        meansOfIdentification: input.meansOfIdentification,
        idNumber:
          input.idNumber === undefined
            ? undefined
            : input.idNumber?.trim() || null,
      },
    });

    const leadCount = await this.prisma.crmLead.count({
      where: { tenantId, contactId: id, deletedAt: null },
    });

    return this.toDto(updated, leadCount);
  }

  async archive(tenantId: string, id: string) {
    await this.requireContact(tenantId, id);
    await this.prisma.crmContact.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    return { message: 'Contact archived' };
  }

  private async requireContact(tenantId: string, id: string) {
    const contact = await this.prisma.crmContact.findFirst({
      where: { id, tenantId, deletedAt: null },
    });

    if (!contact) {
      throw new NotFoundException('Contact not found');
    }

    return contact;
  }

  private toDto(
    row: {
      id: string;
      firstName: string;
      lastName: string;
      email: string | null;
      phone: string | null;
      company: string | null;
      type: string;
      notes: string | null;
      meansOfIdentification: string | null;
      idNumber: string | null;
      profilePicturePath: string | null;
      createdAt: Date;
      updatedAt: Date;
    },
    leadCount: number,
  ) {
    return {
      id: row.id,
      firstName: row.firstName,
      lastName: row.lastName,
      email: row.email,
      phone: row.phone,
      company: row.company,
      type: row.type,
      notes: row.notes,
      meansOfIdentification: row.meansOfIdentification,
      idNumber: row.idNumber,
      profilePictureUrl: row.profilePicturePath
        ? this.objectStorage.resolveFileUrl(
            row.profilePicturePath,
            'crm-contacts',
          )
        : null,
      leadCount,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }
}
