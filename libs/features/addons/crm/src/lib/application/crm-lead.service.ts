import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@saas/database';
import { PaginatedResult } from '@saas/domain-property';
import {
  CreateCrmLeadInput,
  MoveCrmLeadStageInput,
  UpdateCrmLeadInput,
} from '@saas/validation';
import { CrmPipelineStageService } from './crm-pipeline-stage.service';

@Injectable()
export class CrmLeadService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pipelineStages: CrmPipelineStageService,
  ) {}

  async list(
    tenantId: string,
    query: {
      page: number;
      limit: number;
      search?: string;
      stageId?: string;
      source?: string;
    },
  ): Promise<PaginatedResult<ReturnType<typeof this.toDto>>> {
    await this.pipelineStages.ensureDefaults(tenantId);

    const where = {
      tenantId,
      deletedAt: null,
      ...(query.stageId ? { pipelineStageId: query.stageId } : {}),
      ...(query.source ? { source: query.source as never } : {}),
      ...(query.search
        ? {
            OR: [
              {
                title: { contains: query.search, mode: 'insensitive' as const },
              },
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
      this.prisma.crmLead.count({ where }),
      this.prisma.crmLead.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ updatedAt: 'desc' }],
        include: {
          contact: true,
          pipelineStage: true,
          property: true,
        },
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

  async listByStage(tenantId: string, query?: { limit?: number }) {
    await this.pipelineStages.ensureDefaults(tenantId);
    const columnLimit = query?.limit ?? 20;

    const stages = await this.prisma.crmPipelineStage.findMany({
      where: { tenantId },
      orderBy: [{ sortOrder: 'asc' }],
    });

    return Promise.all(
      stages.map(async (stage) => {
        const where = { tenantId, deletedAt: null, pipelineStageId: stage.id };
        const [total, leads] = await Promise.all([
          this.prisma.crmLead.count({ where }),
          this.prisma.crmLead.findMany({
            where,
            orderBy: [{ updatedAt: 'desc' }],
            take: columnLimit,
            include: {
              contact: true,
              pipelineStage: true,
              property: true,
            },
          }),
        ]);

        return {
          stage: {
            id: stage.id,
            slug: stage.slug,
            label: stage.label,
            color: stage.color,
            sortOrder: stage.sortOrder,
            isWon: stage.isWon,
            isLost: stage.isLost,
          },
          leads: leads.map((lead) => this.toDto(lead)),
          total,
          hasMore: total > leads.length,
        };
      }),
    );
  }

  async getById(tenantId: string, id: string) {
    const lead = await this.requireLead(tenantId, id);
    return this.toDto(lead);
  }

  async create(tenantId: string, input: CreateCrmLeadInput) {
    const pipelineStageId = await this.pipelineStages.resolveStageId(
      tenantId,
      input.pipelineStageId,
    );

    if (input.propertyId) {
      const property = await this.prisma.property.findFirst({
        where: { id: input.propertyId, tenantId, deletedAt: null },
      });
      if (!property) {
        throw new BadRequestException('Property not found');
      }
    }

    const contactId = await this.resolveContactId(tenantId, input);

    const created = await this.prisma.crmLead.create({
      data: {
        tenantId,
        title: input.title.trim(),
        contactId,
        pipelineStageId,
        propertyId: input.propertyId ?? null,
        firstName: input.firstName?.trim() || null,
        lastName: input.lastName?.trim() || null,
        email: input.email?.trim() || null,
        phone: input.phone?.trim() || null,
        company: input.company?.trim() || null,
        source: input.source ?? 'other',
        value: input.value ?? null,
        notes: input.notes?.trim() || null,
      },
      include: {
        contact: true,
        pipelineStage: true,
        property: true,
      },
    });

    return this.toDto(created);
  }

  async update(tenantId: string, id: string, input: UpdateCrmLeadInput) {
    await this.requireLead(tenantId, id);

    if (input.pipelineStageId) {
      await this.pipelineStages.resolveStageId(tenantId, input.pipelineStageId);
    }

    if (input.contactId) {
      const contact = await this.prisma.crmContact.findFirst({
        where: { id: input.contactId, tenantId, deletedAt: null },
      });
      if (!contact) {
        throw new BadRequestException('Contact not found');
      }
    }

    if (input.propertyId) {
      const property = await this.prisma.property.findFirst({
        where: { id: input.propertyId, tenantId, deletedAt: null },
      });
      if (!property) {
        throw new BadRequestException('Property not found');
      }
    }

    const updated = await this.prisma.crmLead.update({
      where: { id },
      data: {
        title: input.title?.trim(),
        contactId: input.contactId,
        pipelineStageId: input.pipelineStageId,
        propertyId: input.propertyId,
        firstName:
          input.firstName === undefined
            ? undefined
            : input.firstName?.trim() || null,
        lastName:
          input.lastName === undefined
            ? undefined
            : input.lastName?.trim() || null,
        email:
          input.email === undefined ? undefined : input.email?.trim() || null,
        phone:
          input.phone === undefined ? undefined : input.phone?.trim() || null,
        company:
          input.company === undefined
            ? undefined
            : input.company?.trim() || null,
        source: input.source,
        value: input.value,
        notes:
          input.notes === undefined ? undefined : input.notes?.trim() || null,
      },
      include: {
        contact: true,
        pipelineStage: true,
        property: true,
      },
    });

    return this.toDto(updated);
  }

  async moveStage(tenantId: string, id: string, input: MoveCrmLeadStageInput) {
    await this.requireLead(tenantId, id);
    await this.pipelineStages.resolveStageId(tenantId, input.pipelineStageId);

    const updated = await this.prisma.crmLead.update({
      where: { id },
      data: { pipelineStageId: input.pipelineStageId },
      include: {
        contact: true,
        pipelineStage: true,
        property: true,
      },
    });

    return this.toDto(updated);
  }

  mapToDto(row: {
    id: string;
    title: string;
    contactId: string | null;
    pipelineStageId: string;
    propertyId: string | null;
    firstName: string | null;
    lastName: string | null;
    email: string | null;
    phone: string | null;
    company: string | null;
    source: string;
    value: { toString(): string } | null;
    notes: string | null;
    createdAt: Date;
    updatedAt: Date;
    contact?: { firstName: string; lastName: string } | null;
    pipelineStage: { label: string; color: string };
    property?: { name: string } | null;
  }) {
    return this.toDto(row);
  }

  async remove(tenantId: string, id: string) {
    await this.requireLead(tenantId, id);
    await this.prisma.crmLead.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    return { message: 'Lead deleted' };
  }

  private async resolveContactId(
    tenantId: string,
    input: Pick<
      CreateCrmLeadInput,
      'contactId' | 'firstName' | 'lastName' | 'email' | 'phone' | 'company'
    >,
  ): Promise<string | null> {
    if (input.contactId) {
      const contact = await this.prisma.crmContact.findFirst({
        where: { id: input.contactId, tenantId, deletedAt: null },
      });
      if (!contact) {
        throw new BadRequestException('Contact not found');
      }
      return contact.id;
    }

    const firstName = input.firstName?.trim();
    const lastName = input.lastName?.trim();
    if (!firstName || !lastName) {
      return null;
    }

    const email = input.email?.trim() || null;
    const phone = input.phone?.trim() || null;
    const company = input.company?.trim() || null;

    if (email) {
      const existingByEmail = await this.prisma.crmContact.findFirst({
        where: {
          tenantId,
          deletedAt: null,
          email: { equals: email, mode: 'insensitive' },
        },
      });
      if (existingByEmail) {
        return existingByEmail.id;
      }
    }

    const created = await this.prisma.crmContact.create({
      data: {
        tenantId,
        firstName,
        lastName,
        email,
        phone,
        company,
        type: 'lead',
      },
    });

    return created.id;
  }

  async backfillLeadContacts(tenantId: string): Promise<number> {
    const leads = await this.prisma.crmLead.findMany({
      where: {
        tenantId,
        deletedAt: null,
        contactId: null,
        firstName: { not: null },
        lastName: { not: null },
      },
    });

    let linked = 0;

    for (const lead of leads) {
      const contactId = await this.resolveContactId(tenantId, {
        firstName: lead.firstName ?? undefined,
        lastName: lead.lastName ?? undefined,
        email: lead.email ?? undefined,
        phone: lead.phone ?? undefined,
        company: lead.company ?? undefined,
      });

      if (!contactId) {
        continue;
      }

      await this.prisma.crmLead.update({
        where: { id: lead.id },
        data: { contactId },
      });
      linked++;
    }

    return linked;
  }

  private async requireLead(tenantId: string, id: string) {
    const lead = await this.prisma.crmLead.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: {
        contact: true,
        pipelineStage: true,
        property: true,
      },
    });

    if (!lead) {
      throw new NotFoundException('Lead not found');
    }

    return lead;
  }

  private toDto(row: {
    id: string;
    title: string;
    contactId: string | null;
    pipelineStageId: string;
    propertyId: string | null;
    firstName: string | null;
    lastName: string | null;
    email: string | null;
    phone: string | null;
    company: string | null;
    source: string;
    value: { toString(): string } | null;
    notes: string | null;
    createdAt: Date;
    updatedAt: Date;
    contact?: {
      firstName: string;
      lastName: string;
    } | null;
    pipelineStage: {
      label: string;
      color: string;
    };
    property?: { name: string } | null;
  }) {
    const contactName = row.contact
      ? `${row.contact.firstName} ${row.contact.lastName}`.trim()
      : [row.firstName, row.lastName].filter(Boolean).join(' ') || null;

    return {
      id: row.id,
      title: row.title,
      contactId: row.contactId,
      contactName,
      pipelineStageId: row.pipelineStageId,
      pipelineStageLabel: row.pipelineStage.label,
      pipelineStageColor: row.pipelineStage.color,
      propertyId: row.propertyId,
      propertyName: row.property?.name ?? null,
      firstName: row.firstName,
      lastName: row.lastName,
      email: row.email,
      phone: row.phone,
      company: row.company,
      source: row.source,
      value: row.value?.toString() ?? null,
      notes: row.notes,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }
}
