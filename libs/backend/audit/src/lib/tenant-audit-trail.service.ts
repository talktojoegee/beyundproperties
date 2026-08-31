import { BadRequestException, Injectable } from '@nestjs/common';
import {
  ADDON_SLUGS,
  AuditTrailSourceKey,
  getAuditSourcesForAddonSlug,
  getDefaultAuditSourceLabel,
  isReadableAddonEntitlement,
  resolveAuditTrailAddonSlugFilter,
} from '@saas/constants';
import { Prisma, PrismaService } from '@saas/database';
import {
  ExportTenantAuditTrailInput,
  ListTenantAuditTrailInput,
} from '@saas/validation';
import { buildTenantAuditTrailPdf } from './tenant-audit-trail-pdf.builder';
import { buildTenantAuditTrailXlsx } from './tenant-audit-trail-xlsx.builder';
import { TenantAuditTrailEntry } from './tenant-audit-trail.types';

const EXPORT_ROW_CAP = 10_000;

const SOURCE_DEFAULT_ADDON_SLUG: Record<AuditTrailSourceKey, string> = {
  property_ownership: ADDON_SLUGS.PROPERTIES,
  hr_employee: ADDON_SLUGS.HR,
  workflow: ADDON_SLUGS.WORKFLOW,
  ai_assistant: ADDON_SLUGS.AI_ASSISTANT,
  content_creator: ADDON_SLUGS.CONTENT_CREATOR,
  accounting_journal: ADDON_SLUGS.ACCOUNTING,
  bulk_sms: ADDON_SLUGS.BULK_SMS,
};

type AuditFilterInput = Pick<
  ListTenantAuditTrailInput,
  'addonSlug' | 'module' | 'action' | 'search' | 'dateFrom' | 'dateTo'
>;

@Injectable()
export class TenantAuditTrailService {
  constructor(private readonly prisma: PrismaService) {}

  async list(tenantId: string, query: ListTenantAuditTrailInput) {
    const { rows, total } = await this.collectEntries(tenantId, query, {
      paginate: true,
      page: query.page,
      limit: query.limit,
    });

    return {
      data: rows,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async export(tenantId: string, query: ExportTenantAuditTrailInput) {
    const { rows, total } = await this.collectEntries(tenantId, query, {
      paginate: false,
    });

    if (total > EXPORT_ROW_CAP) {
      throw new BadRequestException(
        `Too many records (${total.toLocaleString()}). Narrow your filters to ${EXPORT_ROW_CAP.toLocaleString()} records or fewer.`,
      );
    }

    const tenant = await this.prisma.tenant.findFirst({
      where: { id: tenantId, deletedAt: null },
      select: { name: true },
    });
    const tenantName = tenant?.name ?? 'Account';
    const generatedAt = new Date();
    const document = {
      tenantName,
      generatedAt,
      filterLabel: await this.describeFilters(tenantId, query),
      rows,
    };

    const dateLabel = generatedAt.toISOString().slice(0, 10);
    const slug = this.slugifyFilename(tenantName);

    if (query.format === 'pdf') {
      const buffer = await buildTenantAuditTrailPdf(document);
      return {
        file: buffer.toString('base64'),
        filename: `audit-trail-${slug}-${dateLabel}.pdf`,
        contentType: 'application/pdf',
      };
    }

    const buffer = await buildTenantAuditTrailXlsx(document);
    return {
      file: buffer.toString('base64'),
      filename: `audit-trail-${slug}-${dateLabel}.xlsx`,
      contentType:
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    };
  }

  private async collectEntries(
    tenantId: string,
    query: AuditFilterInput,
    options: { paginate: boolean; page?: number; limit?: number },
  ): Promise<{ rows: TenantAuditTrailEntry[]; total: number }> {
    const activeAddons = await this.getActiveAuditAddons(tenantId);
    const activeSlugs = [...activeAddons.keys()];
    const addonSlugFilter = resolveAuditTrailAddonSlugFilter(
      query.addonSlug,
      query.module,
    );
    const targetSlugs = addonSlugFilter
      ? activeSlugs.includes(addonSlugFilter)
        ? [addonSlugFilter]
        : []
      : activeSlugs;

    const sourcesToFetch = new Map<AuditTrailSourceKey, string>();
    for (const slug of targetSlugs) {
      const label = activeAddons.get(slug) ?? slug;
      for (const source of getAuditSourcesForAddonSlug(slug)) {
        if (!sourcesToFetch.has(source)) {
          sourcesToFetch.set(
            source,
            addonSlugFilter ? label : getDefaultAuditSourceLabel(source),
          );
        }
      }
    }

    const fetchLimit = options.paginate
      ? (options.page ?? 1) * (options.limit ?? 20)
      : EXPORT_ROW_CAP;

    const batches = await Promise.all(
      [...sourcesToFetch.entries()].map(([source, moduleLabel]) =>
        this.fetchSourceEntries(
          tenantId,
          source,
          SOURCE_DEFAULT_ADDON_SLUG[source],
          moduleLabel,
          query,
          fetchLimit,
        ),
      ),
    );

    const merged = batches
      .flat()
      .sort(
        (left, right) =>
          new Date(right.createdAt).getTime() -
          new Date(left.createdAt).getTime(),
      );

    const actionFiltered = query.action
      ? merged.filter((row) =>
          row.action.toLowerCase().includes(query.action!.toLowerCase()),
        )
      : merged;
    const filtered = this.applySearchFilter(actionFiltered, query.search);
    const total = filtered.length;

    if (!options.paginate) {
      return { rows: filtered.slice(0, EXPORT_ROW_CAP), total };
    }

    const page = options.page ?? 1;
    const limit = options.limit ?? 20;
    const start = (page - 1) * limit;
    return {
      rows: filtered.slice(start, start + limit),
      total,
    };
  }

  private async getActiveAuditAddons(
    tenantId: string,
  ): Promise<Map<string, string>> {
    const installed = await this.prisma.tenantAddon.findMany({
      where: { tenantId },
      include: {
        addon: { select: { slug: true, name: true } },
        subscription: { select: { currentPeriodEnd: true } },
      },
    });

    const addons = new Map<string, string>();
    for (const item of installed) {
      if (
        !isReadableAddonEntitlement({
          status: item.status,
          trialEndsAt: item.trialEndsAt,
          graceEndsAt: item.graceEndsAt,
          currentPeriodEnd: item.subscription?.currentPeriodEnd ?? null,
        })
      ) {
        continue;
      }

      addons.set(item.addon.slug, item.addon.name);
    }

    return addons;
  }

  private async fetchSourceEntries(
    tenantId: string,
    source: AuditTrailSourceKey,
    addonSlug: string,
    moduleLabel: string,
    query: AuditFilterInput,
    take: number,
  ): Promise<TenantAuditTrailEntry[]> {
    const createdAt = this.createdAtRange(query.dateFrom, query.dateTo);
    const actionFilter =
      source === 'property_ownership' || source === 'hr_employee'
        ? query.action
          ? { contains: query.action, mode: 'insensitive' as const }
          : undefined
        : undefined;

    switch (source) {
      case 'property_ownership':
        return this.mapPropertyRows(
          await this.prisma.propertyOwnershipAuditLog.findMany({
            where: {
              tenantId,
              ...(createdAt ? { createdAt } : {}),
              ...(actionFilter ? { action: actionFilter } : {}),
            },
            take,
            orderBy: { createdAt: 'desc' },
            include: {
              actor: {
                select: {
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
              property: {
                select: { name: true, propertyCode: true },
              },
            },
          }),
          addonSlug,
          moduleLabel,
        );
      case 'hr_employee':
        return this.mapHrRows(
          await this.prisma.hrEmployeeAuditLog.findMany({
            where: {
              tenantId,
              ...(createdAt ? { createdAt } : {}),
              ...(actionFilter ? { action: actionFilter } : {}),
            },
            take,
            orderBy: { createdAt: 'desc' },
            include: {
              actor: {
                select: {
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
              employee: {
                select: {
                  firstName: true,
                  lastName: true,
                  employeeNumber: true,
                },
              },
            },
          }),
          addonSlug,
          moduleLabel,
        );
      case 'workflow':
        return this.mapWorkflowRows(
          await this.prisma.workflowAction.findMany({
            where: {
              tenantId,
              ...(createdAt ? { createdAt } : {}),
            },
            take,
            orderBy: { createdAt: 'desc' },
            include: {
              actor: {
                include: {
                  user: {
                    select: {
                      firstName: true,
                      lastName: true,
                      email: true,
                    },
                  },
                },
              },
              request: {
                select: {
                  title: true,
                  referenceNumber: true,
                },
              },
            },
          }),
          addonSlug,
          moduleLabel,
        );
      case 'ai_assistant':
        return this.mapAiRows(
          await this.prisma.aiAuditLog.findMany({
            where: {
              tenantId,
              ...(createdAt ? { createdAt } : {}),
            },
            take,
            orderBy: { createdAt: 'desc' },
          }),
          addonSlug,
          moduleLabel,
        );
      case 'content_creator':
        return this.mapCreatorRows(
          await this.prisma.creatorAuditLog.findMany({
            where: {
              tenantId,
              ...(createdAt ? { createdAt } : {}),
            },
            take,
            orderBy: { createdAt: 'desc' },
          }),
          addonSlug,
          moduleLabel,
        );
      case 'accounting_journal':
        return this.mapAccountingRows(
          await this.prisma.accountingJournalEntry.findMany({
            where: {
              tenantId,
              ...(createdAt
                ? {
                    OR: [
                      { createdAt },
                      { postedAt: createdAt },
                      { voidedAt: createdAt },
                    ],
                  }
                : {}),
            },
            take,
            orderBy: { createdAt: 'desc' },
            include: {
              createdBy: {
                include: {
                  user: {
                    select: {
                      firstName: true,
                      lastName: true,
                      email: true,
                    },
                  },
                },
              },
            },
          }),
          addonSlug,
          moduleLabel,
        );
      case 'bulk_sms':
        return this.mapBulkSmsRows(
          await this.prisma.bulkSmsMessage.findMany({
            where: {
              tenantId,
              ...(createdAt
                ? {
                    OR: [{ createdAt }, { sentAt: createdAt }],
                  }
                : {}),
            },
            take,
            orderBy: { createdAt: 'desc' },
          }),
          addonSlug,
          moduleLabel,
        );
      default:
        return [];
    }
  }

  private mapPropertyRows(
    rows: Array<{
      id: string;
      action: string;
      summary: string;
      createdAt: Date;
      actor: {
        firstName: string | null;
        lastName: string | null;
        email: string;
      } | null;
      property: { name: string; propertyCode: string | null } | null;
    }>,
    addonSlug: string,
    moduleLabel: string,
  ): TenantAuditTrailEntry[] {
    return rows.map((row) => ({
      id: `property_ownership:${row.id}`,
      source: 'property_ownership',
      addonSlug,
      module: moduleLabel,
      action: this.formatActionLabel(row.action),
      summary: row.summary,
      actorName: this.formatPersonName(row.actor),
      actorEmail: row.actor?.email ?? null,
      entityLabel: row.property
        ? `${row.property.name}${row.property.propertyCode ? ` (${row.property.propertyCode})` : ''}`
        : null,
      createdAt: row.createdAt.toISOString(),
    }));
  }

  private mapHrRows(
    rows: Array<{
      id: string;
      action: string;
      summary: string | null;
      createdAt: Date;
      actor: {
        firstName: string | null;
        lastName: string | null;
        email: string;
      } | null;
      employee: {
        firstName: string;
        lastName: string;
        employeeNumber: string | null;
      };
    }>,
    addonSlug: string,
    moduleLabel: string,
  ): TenantAuditTrailEntry[] {
    return rows.map((row) => ({
      id: `hr_employee:${row.id}`,
      source: 'hr_employee',
      addonSlug,
      module: moduleLabel,
      action: this.formatActionLabel(row.action),
      summary: row.summary ?? 'Employee record updated',
      actorName: this.formatPersonName(row.actor),
      actorEmail: row.actor?.email ?? null,
      entityLabel: `${row.employee.firstName} ${row.employee.lastName}`.trim(),
      createdAt: row.createdAt.toISOString(),
    }));
  }

  private mapWorkflowRows(
    rows: Array<{
      id: string;
      actionType: string;
      previousStatus: string;
      newStatus: string;
      comment: string | null;
      createdAt: Date;
      actor: {
        user: {
          firstName: string | null;
          lastName: string | null;
          email: string;
        };
      };
      request: { title: string; referenceNumber: string };
    }>,
    addonSlug: string,
    moduleLabel: string,
  ): TenantAuditTrailEntry[] {
    return rows.map((row) => ({
      id: `workflow:${row.id}`,
      source: 'workflow',
      addonSlug,
      module: moduleLabel,
      action: this.formatActionLabel(row.actionType),
      summary: [`${row.previousStatus} → ${row.newStatus}`, row.comment?.trim()]
        .filter(Boolean)
        .join(' · '),
      actorName: this.formatPersonName(row.actor.user),
      actorEmail: row.actor.user.email,
      entityLabel: `${row.request.referenceNumber} · ${row.request.title}`,
      createdAt: row.createdAt.toISOString(),
    }));
  }

  private mapAiRows(
    rows: Array<{
      id: string;
      eventType: string;
      action: string | null;
      toolName: string | null;
      targetRecordType: string | null;
      success: boolean;
      errorMessage: string | null;
      createdAt: Date;
    }>,
    addonSlug: string,
    moduleLabel: string,
  ): TenantAuditTrailEntry[] {
    return rows.map((row) => ({
      id: `ai_assistant:${row.id}`,
      source: 'ai_assistant',
      addonSlug,
      module: moduleLabel,
      action: this.formatActionLabel(row.action ?? row.eventType),
      summary:
        [
          row.toolName ? `Tool: ${row.toolName}` : null,
          row.targetRecordType ? `Target: ${row.targetRecordType}` : null,
          row.success ? null : (row.errorMessage ?? 'Action failed'),
        ]
          .filter(Boolean)
          .join(' · ') || 'AI assistant activity',
      actorName: null,
      actorEmail: null,
      entityLabel: row.toolName,
      createdAt: row.createdAt.toISOString(),
    }));
  }

  private mapCreatorRows(
    rows: Array<{
      id: string;
      action: string;
      resourceType: string;
      resourceId: string | null;
      createdAt: Date;
    }>,
    addonSlug: string,
    moduleLabel: string,
  ): TenantAuditTrailEntry[] {
    return rows.map((row) => ({
      id: `content_creator:${row.id}`,
      source: 'content_creator',
      addonSlug,
      module: moduleLabel,
      action: this.formatActionLabel(row.action),
      summary: `${row.resourceType}${row.resourceId ? ` (${row.resourceId})` : ''}`,
      actorName: null,
      actorEmail: null,
      entityLabel: row.resourceType,
      createdAt: row.createdAt.toISOString(),
    }));
  }

  private mapAccountingRows(
    rows: Array<{
      id: string;
      entryNumber: string;
      description: string;
      status: string;
      voidReason: string | null;
      postedAt: Date | null;
      voidedAt: Date | null;
      createdAt: Date;
      createdBy: {
        user: {
          firstName: string | null;
          lastName: string | null;
          email: string;
        };
      } | null;
    }>,
    addonSlug: string,
    moduleLabel: string,
  ): TenantAuditTrailEntry[] {
    return rows.map((row) => {
      const isVoided = row.status === 'voided';
      const isPosted = row.status === 'posted';
      const action = isVoided ? 'voided' : isPosted ? 'posted' : 'draft';
      const activityAt =
        (isVoided && row.voidedAt) ||
        (isPosted && row.postedAt) ||
        row.createdAt;

      return {
        id: `accounting_journal:${row.id}`,
        source: 'accounting_journal',
        addonSlug,
        module: moduleLabel,
        action: this.formatActionLabel(action),
        summary:
          isVoided && row.voidReason
            ? `${row.description} — ${row.voidReason}`
            : row.description,
        actorName: row.createdBy
          ? this.formatPersonName(row.createdBy.user)
          : null,
        actorEmail: row.createdBy?.user.email ?? null,
        entityLabel: row.entryNumber,
        createdAt: activityAt.toISOString(),
      };
    });
  }

  private mapBulkSmsRows(
    rows: Array<{
      id: string;
      senderIdLabel: string;
      recipientCount: number;
      pages: number;
      cost: Prisma.Decimal;
      status: string;
      message: string;
      sentAt: Date | null;
      createdAt: Date;
    }>,
    addonSlug: string,
    moduleLabel: string,
  ): TenantAuditTrailEntry[] {
    return rows.map((row) => ({
      id: `bulk_sms:${row.id}`,
      source: 'bulk_sms',
      addonSlug,
      module: moduleLabel,
      action: this.formatActionLabel(row.status),
      summary: `${row.recipientCount} recipient${row.recipientCount === 1 ? '' : 's'} · ${row.pages} page${row.pages === 1 ? '' : 's'} · ${row.senderIdLabel}: ${row.message}`,
      actorName: null,
      actorEmail: null,
      entityLabel: `₦${Number(row.cost).toFixed(2)}`,
      createdAt: (row.sentAt ?? row.createdAt).toISOString(),
    }));
  }

  private applySearchFilter(
    rows: TenantAuditTrailEntry[],
    search?: string,
  ): TenantAuditTrailEntry[] {
    if (!search?.trim()) {
      return rows;
    }

    const needle = search.trim().toLowerCase();
    return rows.filter((row) =>
      [
        row.module,
        row.action,
        row.summary,
        row.entityLabel,
        row.actorName,
        row.actorEmail,
      ]
        .filter(Boolean)
        .some((value) => value!.toLowerCase().includes(needle)),
    );
  }

  private createdAtRange(dateFrom?: string, dateTo?: string) {
    const range: Prisma.DateTimeFilter = {};
    if (dateFrom) {
      range.gte = this.parseDateStart(dateFrom);
    }
    if (dateTo) {
      range.lte = this.parseDateEnd(dateTo);
    }
    return Object.keys(range).length > 0 ? range : undefined;
  }

  private parseDateStart(value: string) {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
  }

  private parseDateEnd(value: string) {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(Date.UTC(year, month - 1, day, 23, 59, 59, 999));
  }

  private formatPersonName(
    person?: {
      firstName?: string | null;
      lastName?: string | null;
      email?: string;
    } | null,
  ) {
    if (!person) {
      return null;
    }
    const name = [person.firstName, person.lastName]
      .filter(Boolean)
      .join(' ')
      .trim();
    return name || person.email || null;
  }

  private formatActionLabel(action: string) {
    return action
      .split(/[_\s.-]+/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }

  private async describeFilters(tenantId: string, query: AuditFilterInput) {
    const parts: string[] = [];
    const addonSlugFilter = resolveAuditTrailAddonSlugFilter(
      query.addonSlug,
      query.module,
    );
    if (addonSlugFilter) {
      const activeAddons = await this.getActiveAuditAddons(tenantId);
      parts.push(
        `Addon: ${activeAddons.get(addonSlugFilter) ?? addonSlugFilter}`,
      );
    }
    if (query.action) {
      parts.push(`Action: ${query.action}`);
    }
    if (query.search) {
      parts.push(`Search: ${query.search}`);
    }
    if (query.dateFrom || query.dateTo) {
      parts.push(`Date: ${query.dateFrom ?? '…'} to ${query.dateTo ?? '…'}`);
    }
    return parts.length > 0 ? parts.join(' · ') : 'All activity';
  }

  private slugifyFilename(value: string) {
    return (
      value
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'account'
    );
  }
}
