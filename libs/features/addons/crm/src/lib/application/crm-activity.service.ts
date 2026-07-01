import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@saas/database';
import { PaginatedResult } from '@saas/domain-property';
import {
  CreateCrmActivityInput,
  UpdateCrmActivityInput,
} from '@saas/validation';

type ActivityRow = {
  id: string;
  leadId: string | null;
  contactId: string | null;
  createdByMembershipId: string | null;
  type: string;
  subject: string;
  body: string | null;
  dueAt: Date | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  lead?: { id: string; title: string } | null;
  contact?: {
    id: string;
    firstName: string;
    lastName: string;
  } | null;
  createdBy?: {
    id: string;
    user: {
      firstName: string | null;
      lastName: string | null;
      email: string;
    };
  } | null;
};

@Injectable()
export class CrmActivityService {
  constructor(private readonly prisma: PrismaService) {}

  async list(
    tenantId: string,
    query: {
      page: number;
      limit: number;
      search?: string;
      leadId?: string;
      contactId?: string;
      type?: string;
      linkedTo?: 'lead' | 'contact';
      dateFrom?: string;
      dateTo?: string;
    },
  ): Promise<PaginatedResult<ReturnType<typeof this.toDto>>> {
    const createdAtFilter = this.buildCreatedAtFilter(
      query.dateFrom,
      query.dateTo,
    );

    const where = {
      tenantId,
      ...(query.leadId ? { leadId: query.leadId } : {}),
      ...(query.contactId ? { contactId: query.contactId } : {}),
      ...(query.type ? { type: query.type as never } : {}),
      ...(query.linkedTo === 'lead'
        ? { leadId: { not: null } }
        : query.linkedTo === 'contact'
          ? { contactId: { not: null } }
          : {}),
      ...(createdAtFilter ? { createdAt: createdAtFilter } : {}),
      ...(query.search
        ? {
            OR: [
              {
                subject: {
                  contains: query.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                body: { contains: query.search, mode: 'insensitive' as const },
              },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.crmActivity.count({ where }),
      this.prisma.crmActivity.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ createdAt: 'desc' }],
        include: this.activityIncludes(),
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

  async create(
    tenantId: string,
    input: CreateCrmActivityInput,
    createdByMembershipId?: string,
  ) {
    if (!input.leadId && !input.contactId) {
      throw new BadRequestException(
        'Activity must be linked to a lead or contact',
      );
    }

    if (input.leadId) {
      const lead = await this.prisma.crmLead.findFirst({
        where: { id: input.leadId, tenantId, deletedAt: null },
      });
      if (!lead) {
        throw new BadRequestException('Lead not found');
      }
    }

    if (input.contactId) {
      const contact = await this.prisma.crmContact.findFirst({
        where: { id: input.contactId, tenantId, deletedAt: null },
      });
      if (!contact) {
        throw new BadRequestException('Contact not found');
      }
    }

    const created = await this.prisma.crmActivity.create({
      data: {
        tenantId,
        leadId: input.leadId ?? null,
        contactId: input.contactId ?? null,
        createdByMembershipId: createdByMembershipId ?? null,
        type: input.type ?? 'note',
        subject: input.subject.trim(),
        body: input.body?.trim() || null,
        dueAt: input.dueAt ? new Date(input.dueAt) : null,
      },
      include: this.activityIncludes(),
    });

    return this.toDto(created);
  }

  async update(tenantId: string, id: string, input: UpdateCrmActivityInput) {
    await this.requireActivity(tenantId, id);

    const updated = await this.prisma.crmActivity.update({
      where: { id },
      data: {
        type: input.type,
        subject: input.subject?.trim(),
        body: input.body === undefined ? undefined : input.body?.trim() || null,
        dueAt:
          input.dueAt === undefined
            ? undefined
            : input.dueAt
              ? new Date(input.dueAt)
              : null,
        completedAt:
          input.completedAt === undefined
            ? undefined
            : input.completedAt
              ? new Date(input.completedAt)
              : null,
      },
      include: this.activityIncludes(),
    });

    return this.toDto(updated);
  }

  async remove(tenantId: string, id: string) {
    await this.requireActivity(tenantId, id);
    await this.prisma.crmActivity.delete({ where: { id } });
    return { message: 'Activity deleted' };
  }

  private activityIncludes() {
    return {
      lead: {
        select: { id: true, title: true },
      },
      contact: {
        select: { id: true, firstName: true, lastName: true },
      },
      createdBy: {
        select: {
          id: true,
          user: {
            select: {
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
      },
    };
  }

  private buildCreatedAtFilter(dateFrom?: string, dateTo?: string) {
    if (!dateFrom && !dateTo) {
      return undefined;
    }

    const filter: { gte?: Date; lte?: Date } = {};

    if (dateFrom) {
      const from = new Date(`${dateFrom}T00:00:00.000Z`);
      filter.gte = from;
    }

    if (dateTo) {
      const to = new Date(`${dateTo}T23:59:59.999Z`);
      filter.lte = to;
    }

    return filter;
  }

  private async requireActivity(tenantId: string, id: string) {
    const activity = await this.prisma.crmActivity.findFirst({
      where: { id, tenantId },
    });

    if (!activity) {
      throw new NotFoundException('Activity not found');
    }

    return activity;
  }

  private formatUserName(user: {
    firstName: string | null;
    lastName: string | null;
    email: string;
  }) {
    const name = [user.firstName, user.lastName]
      .filter(Boolean)
      .join(' ')
      .trim();
    return name || user.email;
  }

  private formatContactName(contact: { firstName: string; lastName: string }) {
    return [contact.firstName, contact.lastName]
      .filter(Boolean)
      .join(' ')
      .trim();
  }

  private toDto(row: ActivityRow) {
    return {
      id: row.id,
      leadId: row.leadId,
      leadTitle: row.lead?.title ?? null,
      contactId: row.contactId,
      contactName: row.contact ? this.formatContactName(row.contact) : null,
      createdByMembershipId: row.createdByMembershipId,
      createdByName: row.createdBy
        ? this.formatUserName(row.createdBy.user)
        : null,
      createdByEmail: row.createdBy?.user.email ?? null,
      type: row.type,
      subject: row.subject,
      body: row.body,
      dueAt: row.dueAt?.toISOString() ?? null,
      completedAt: row.completedAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }
}
