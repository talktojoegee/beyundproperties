import { BadRequestException, Injectable } from '@nestjs/common';
import {
  ADDON_SLUGS,
  REPORT_MODULES,
  isReadableAddonEntitlement,
  type AddonSlug,
} from '@saas/constants';
import { PrismaService } from '@saas/database';
import type {
  GenerateTenantReportInput,
  ReportsAnalyticsQuery,
} from '@saas/validation';
import { ReportsDetailService } from './reports-detail.service';
import {
  buildTenantReportPdf,
  type TenantReportDocument,
} from './reports-pdf.builder';
import { buildTenantReportXlsx } from './reports-xlsx.builder';

export type ReportMetricDto = {
  key: string;
  label: string;
  value: number;
};

export type ReportSectionDto = {
  slug: string;
  title: string;
  description: string;
  href: string;
  metrics: ReportMetricDto[];
};

export type ReportsOverviewDto = {
  generatedAt: string;
  activeAddonCount: number;
  sectionCount: number;
  sections: ReportSectionDto[];
};

export type ReportsAnalyticsDto = {
  generatedAt: string;
  dateFrom: string;
  dateTo: string;
  windowLabel: string;
  availableModules: Array<{ slug: string; title: string }>;
  selectedModules: string[];
  kpis: Array<{
    key: string;
    label: string;
    value: number;
    hint?: string;
  }>;
  activityByDay: Array<{
    date: string;
    total: number;
    byModule: Record<string, number>;
  }>;
  moduleTotals: Array<{
    slug: string;
    title: string;
    href: string;
    activity: number;
    metrics: ReportMetricDto[];
  }>;
  insights: string[];
  detailRows: Array<{
    module: string;
    metric: string;
    value: number;
  }>;
};

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly detail: ReportsDetailService,
  ) {}

  async getOverview(tenantId: string): Promise<ReportsOverviewDto> {
    const analytics = await this.getAnalytics(tenantId, defaultLast30Days());
    return {
      generatedAt: analytics.generatedAt,
      activeAddonCount: analytics.availableModules.length,
      sectionCount: analytics.moduleTotals.length,
      sections: analytics.moduleTotals.map((module) => ({
        slug: module.slug,
        title: module.title,
        description:
          REPORT_MODULES.find((item) => item.slug === module.slug)
            ?.description ?? '',
        href: module.href,
        metrics: module.metrics,
      })),
    };
  }

  async getAnalytics(
    tenantId: string,
    query: ReportsAnalyticsQuery,
  ): Promise<ReportsAnalyticsDto> {
    const { from, to } = resolveDayBounds(query.dateFrom, query.dateTo);
    const activeSlugs = await this.getActiveAddonSlugs(tenantId);
    const available = REPORT_MODULES.filter((module) =>
      activeSlugs.includes(module.slug),
    );
    const selected = resolveSelectedModules(query.modules, available);

    const days = enumerateDays(query.dateFrom, query.dateTo);
    const activityByDay = days.map((date) => ({
      date,
      total: 0,
      byModule: {} as Record<string, number>,
    }));
    const dayIndex = new Map(days.map((date, index) => [date, index]));

    const moduleTotals: ReportsAnalyticsDto['moduleTotals'] = [];
    const detailRows: ReportsAnalyticsDto['detailRows'] = [];

    for (const module of available) {
      if (!selected.includes(module.slug)) continue;

      const [snapshot, timeline] = await Promise.all([
        this.collectMetrics(tenantId, module.slug),
        this.collectActivityByDay(tenantId, module.slug, from, to),
      ]);

      let activity = 0;
      for (const point of timeline) {
        const index = dayIndex.get(point.date);
        if (index == null) continue;
        activityByDay[index].byModule[module.slug] = point.count;
        activityByDay[index].total += point.count;
        activity += point.count;
      }

      const metrics = module.metrics.map((metric) => ({
        key: metric.key,
        label: metric.label,
        value: snapshot[metric.key] ?? 0,
      }));

      moduleTotals.push({
        slug: module.slug,
        title: module.title,
        href: module.href,
        activity,
        metrics,
      });

      for (const metric of metrics) {
        detailRows.push({
          module: module.title,
          metric: metric.label,
          value: metric.value,
        });
      }
    }

    const totalActivity = activityByDay.reduce(
      (sum, day) => sum + day.total,
      0,
    );
    const busiest = [...activityByDay].sort((a, b) => b.total - a.total)[0];
    const topModule = [...moduleTotals].sort(
      (a, b) => b.activity - a.activity,
    )[0];

    const insights: string[] = [];
    if (totalActivity === 0) {
      insights.push(
        'No recorded activity in this period for the selected modules. Try expanding the date range or activating more addons.',
      );
    } else {
      insights.push(
        `${formatCount(totalActivity)} activity events across ${moduleTotals.length} module${moduleTotals.length === 1 ? '' : 's'} in this window.`,
      );
      if (busiest && busiest.total > 0) {
        insights.push(
          `Busiest day was ${busiest.date} with ${formatCount(busiest.total)} events.`,
        );
      }
      if (topModule && topModule.activity > 0) {
        insights.push(
          `${topModule.title} led activity with ${formatCount(topModule.activity)} events.`,
        );
      }
    }

    return {
      generatedAt: new Date().toISOString(),
      dateFrom: query.dateFrom,
      dateTo: query.dateTo,
      windowLabel: `${formatIsoToNg(query.dateFrom)} → ${formatIsoToNg(query.dateTo)}`,
      availableModules: available.map((module) => ({
        slug: module.slug,
        title: module.title,
      })),
      selectedModules: selected,
      kpis: [
        {
          key: 'activity',
          label: 'Period activity',
          value: totalActivity,
          hint: 'Creates / updates captured in range',
        },
        {
          key: 'modules',
          label: 'Modules in view',
          value: moduleTotals.length,
        },
        {
          key: 'avgDaily',
          label: 'Avg daily activity',
          value:
            days.length === 0
              ? 0
              : Math.round((totalActivity / days.length) * 10) / 10,
        },
        {
          key: 'peakDay',
          label: 'Peak day events',
          value: busiest?.total ?? 0,
        },
      ],
      activityByDay,
      moduleTotals,
      insights,
      detailRows,
    };
  }

  async exportReport(
    tenantId: string,
    input: GenerateTenantReportInput,
    generatedBy: string,
  ) {
    if (input.mode === 'detail') {
      return this.exportDetailReport(tenantId, input, generatedBy);
    }

    const analytics = await this.getAnalytics(tenantId, {
      dateFrom: input.dateFrom,
      dateTo: input.dateTo,
      modules: input.modules?.join(','),
    });

    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { name: true, slug: true },
    });

    const document: TenantReportDocument = {
      title: 'Workspace Performance Report',
      subtitle: 'Cross-addon activity and KPI snapshot for stakeholders',
      tenantName: tenant?.name ?? 'Workspace',
      generatedAt: new Date(),
      generatedBy: generatedBy || 'Member',
      windowLabel: analytics.windowLabel,
      kpis: analytics.kpis.map((kpi) => ({
        label: kpi.label,
        value: formatCount(kpi.value),
      })),
      notes: analytics.insights,
      tables: [
        {
          title: 'Module activity',
          columns: [
            { key: 'module', header: 'Module' },
            { key: 'activity', header: 'Period activity' },
            ...uniqueMetricHeaders(analytics.moduleTotals).map((header) => ({
              key: header.key,
              header: header.label,
            })),
          ],
          rows: analytics.moduleTotals.map((module) => {
            const row: Record<string, string | number> = {
              module: module.title,
              activity: module.activity,
            };
            for (const metric of module.metrics) {
              row[metric.key] = metric.value;
            }
            return row;
          }),
        },
        {
          title: 'Daily activity',
          columns: [
            { key: 'date', header: 'Date' },
            { key: 'total', header: 'Total events' },
          ],
          rows: analytics.activityByDay.map((day) => ({
            date: day.date,
            total: day.total,
          })),
        },
        {
          title: 'KPI detail',
          columns: [
            { key: 'module', header: 'Module' },
            { key: 'metric', header: 'Metric' },
            { key: 'value', header: 'Value' },
          ],
          rows: analytics.detailRows.map((row) => ({
            module: row.module,
            metric: row.metric,
            value: row.value,
          })),
        },
      ],
    };

    return this.encodeExport(
      document,
      input.format,
      tenant?.slug,
      input.dateTo,
    );
  }

  private async exportDetailReport(
    tenantId: string,
    input: GenerateTenantReportInput,
    generatedBy: string,
  ) {
    if (!input.module) {
      throw new BadRequestException('module is required for detail exports');
    }

    const detail = await this.detail.getDetail(
      tenantId,
      {
        module: input.module,
        dateFrom: input.dateFrom,
        dateTo: input.dateTo,
        status: input.status,
        search: input.search,
        page: 1,
        pageSize: 50,
      },
      { forExport: true },
    );

    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { name: true, slug: true },
    });

    const document: TenantReportDocument = {
      title: `${detail.title} detail report`,
      subtitle: detail.description,
      tenantName: tenant?.name ?? 'Workspace',
      generatedAt: new Date(),
      generatedBy: generatedBy || 'Member',
      windowLabel: detail.windowLabel,
      kpis: [
        { label: 'Records', value: formatCount(detail.total) },
        { label: 'Module', value: detail.title },
        {
          label: 'Exported rows',
          value: formatCount(detail.rows.length),
        },
      ],
      notes: [
        `Addon-specific ledger for ${detail.title}.`,
        input.status ? `Status filter: ${input.status}.` : 'All statuses.',
        input.search ? `Search: “${input.search}”.` : 'No search filter.',
      ],
      tables: [
        {
          title: `${detail.title} records`,
          columns: [
            { key: 'sn', header: 'S/N' },
            ...detail.columns.map((column) => ({
              key: column.key,
              header: column.label,
            })),
          ],
          rows: detail.rows.map((row, index) => {
            const mapped: Record<string, string | number> = {
              sn: index + 1,
            };
            for (const column of detail.columns) {
              const value = row[column.key];
              mapped[column.key] =
                value === null || value === undefined ? '—' : value;
            }
            return mapped;
          }),
        },
      ],
    };

    return this.encodeExport(
      document,
      input.format,
      tenant?.slug,
      input.dateTo,
      detail.module,
    );
  }

  private async encodeExport(
    document: TenantReportDocument,
    format: 'pdf' | 'xlsx',
    slug: string | undefined,
    dateTo: string,
    moduleSlug?: string,
  ) {
    const buffer =
      format === 'pdf'
        ? await buildTenantReportPdf(document)
        : await buildTenantReportXlsx(document);

    const stamp = dateTo.replace(/-/g, '');
    const workspace = slug ?? 'workspace';
    const modulePart = moduleSlug ? `-${moduleSlug}` : '';
    const filename =
      format === 'pdf'
        ? `${workspace}-report${modulePart}-${stamp}.pdf`
        : `${workspace}-report${modulePart}-${stamp}.xlsx`;

    return {
      file: buffer.toString('base64'),
      filename,
      contentType:
        format === 'pdf'
          ? 'application/pdf'
          : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    };
  }

  private async getActiveAddonSlugs(tenantId: string): Promise<string[]> {
    const rows = await this.prisma.tenantAddon.findMany({
      where: { tenantId },
      include: { addon: true, subscription: true },
    });

    return rows
      .filter((row) =>
        isReadableAddonEntitlement({
          status: row.status,
          trialEndsAt: row.trialEndsAt,
          graceEndsAt: row.graceEndsAt,
        }),
      )
      .map((row) => row.addon.slug);
  }

  private async collectActivityByDay(
    tenantId: string,
    slug: AddonSlug,
    from: Date,
    to: Date,
  ): Promise<Array<{ date: string; count: number }>> {
    try {
      const rows = await this.fetchCreatedAt(tenantId, slug, from, to);
      const buckets = new Map<string, number>();
      for (const createdAt of rows) {
        const key = toYmdUtc(createdAt);
        buckets.set(key, (buckets.get(key) ?? 0) + 1);
      }
      return [...buckets.entries()].map(([date, count]) => ({ date, count }));
    } catch {
      return [];
    }
  }

  private async fetchCreatedAt(
    tenantId: string,
    slug: AddonSlug,
    from: Date,
    to: Date,
  ): Promise<Date[]> {
    const where = { tenantId, createdAt: { gte: from, lte: to } };
    const select = { createdAt: true } as const;

    switch (slug) {
      case ADDON_SLUGS.HR: {
        const rows = await this.prisma.hrEmployee.findMany({ where, select });
        return rows.map((row) => row.createdAt);
      }
      case ADDON_SLUGS.LEAVE: {
        const rows = await this.prisma.hrLeaveApplication.findMany({
          where,
          select,
        });
        return rows.map((row) => row.createdAt);
      }
      case ADDON_SLUGS.TIMESHEET: {
        const rows = await this.prisma.timesheetPeriod.findMany({
          where,
          select,
        });
        return rows.map((row) => row.createdAt);
      }
      case ADDON_SLUGS.PAYROLL: {
        const rows = await this.prisma.hrPayslip.findMany({ where, select });
        return rows.map((row) => row.createdAt);
      }
      case ADDON_SLUGS.CRM: {
        const [leads, contacts, invoices] = await Promise.all([
          this.prisma.crmLead.findMany({ where, select }),
          this.prisma.crmContact.findMany({ where, select }),
          this.prisma.crmInvoice.findMany({ where, select }),
        ]);
        return [...leads, ...contacts, ...invoices].map((row) => row.createdAt);
      }
      case ADDON_SLUGS.ACCOUNTING: {
        const rows = await this.prisma.accountingJournalEntry.findMany({
          where,
          select,
        });
        return rows.map((row) => row.createdAt);
      }
      case ADDON_SLUGS.PROPERTIES: {
        const [properties, listings] = await Promise.all([
          this.prisma.property.findMany({ where, select }),
          this.prisma.propertyListing.findMany({ where, select }),
        ]);
        return [...properties, ...listings].map((row) => row.createdAt);
      }
      case ADDON_SLUGS.TENANCY: {
        const rows = await this.prisma.lease.findMany({ where, select });
        return rows.map((row) => row.createdAt);
      }
      case ADDON_SLUGS.OWNERSHIP: {
        const rows = await this.prisma.owner.findMany({
          where: { ...where, deletedAt: null },
          select,
        });
        return rows.map((row) => row.createdAt);
      }
      case ADDON_SLUGS.AGENTS: {
        const rows = await this.prisma.propertyAgent.findMany({
          where,
          select,
        });
        return rows.map((row) => row.createdAt);
      }
      case ADDON_SLUGS.PROJECTS: {
        const [projects, tasks] = await Promise.all([
          this.prisma.project.findMany({ where, select }),
          this.prisma.projectTask.findMany({ where, select }),
        ]);
        return [...projects, ...tasks].map((row) => row.createdAt);
      }
      case ADDON_SLUGS.WORKFLOW: {
        const rows = await this.prisma.workflowRequest.findMany({
          where,
          select,
        });
        return rows.map((row) => row.createdAt);
      }
      case ADDON_SLUGS.CALENDAR: {
        const rows = await this.prisma.calendarEntry.findMany({
          where,
          select,
        });
        return rows.map((row) => row.createdAt);
      }
      case ADDON_SLUGS.CHAT: {
        const rows = await this.prisma.chatRoom.findMany({ where, select });
        return rows.map((row) => row.createdAt);
      }
      case ADDON_SLUGS.MEMO: {
        const rows = await this.prisma.officeMemo.findMany({ where, select });
        return rows.map((row) => row.createdAt);
      }
      case ADDON_SLUGS.BULK_SMS: {
        const rows = await this.prisma.bulkSmsMessage.findMany({
          where,
          select,
        });
        return rows.map((row) => row.createdAt);
      }
      case ADDON_SLUGS.LOGISTICS: {
        const rows = await this.prisma.logisticsShipment.findMany({
          where,
          select,
        });
        return rows.map((row) => row.createdAt);
      }
      case ADDON_SLUGS.MEDIA: {
        const rows = await this.prisma.tenantMediaFile.findMany({
          where,
          select,
        });
        return rows.map((row) => row.createdAt);
      }
      case ADDON_SLUGS.CONTENT_CREATOR: {
        const rows = await this.prisma.creatorPost.findMany({ where, select });
        return rows.map((row) => row.createdAt);
      }
      case ADDON_SLUGS.AI_ASSISTANT: {
        const rows = await this.prisma.aiConversation.findMany({
          where,
          select,
        });
        return rows.map((row) => row.createdAt);
      }
      default:
        return [];
    }
  }

  private async collectMetrics(
    tenantId: string,
    slug: AddonSlug,
  ): Promise<Record<string, number>> {
    try {
      switch (slug) {
        case ADDON_SLUGS.HR: {
          const [employees, activeEmployees, departments] = await Promise.all([
            this.prisma.hrEmployee.count({ where: { tenantId } }),
            this.prisma.hrEmployee.count({
              where: { tenantId, status: 'active' },
            }),
            this.prisma.hrDepartment.count({ where: { tenantId } }),
          ]);
          return { employees, activeEmployees, departments };
        }
        case ADDON_SLUGS.LEAVE: {
          const [applications, pending, approved] = await Promise.all([
            this.prisma.hrLeaveApplication.count({ where: { tenantId } }),
            this.prisma.hrLeaveApplication.count({
              where: { tenantId, status: 'pending' },
            }),
            this.prisma.hrLeaveApplication.count({
              where: { tenantId, status: 'approved' },
            }),
          ]);
          return { applications, pending, approved };
        }
        case ADDON_SLUGS.TIMESHEET: {
          const [periods, submitted, open] = await Promise.all([
            this.prisma.timesheetPeriod.count({ where: { tenantId } }),
            this.prisma.timesheetPeriod.count({
              where: { tenantId, status: 'submitted' },
            }),
            this.prisma.timesheetPeriod.count({
              where: { tenantId, status: 'open' },
            }),
          ]);
          return { periods, submitted, open };
        }
        case ADDON_SLUGS.PAYROLL: {
          const payslips = await this.prisma.hrPayslip.count({
            where: { tenantId },
          });
          return { payslips };
        }
        case ADDON_SLUGS.CRM: {
          const [leads, contacts, invoices] = await Promise.all([
            this.prisma.crmLead.count({ where: { tenantId } }),
            this.prisma.crmContact.count({ where: { tenantId } }),
            this.prisma.crmInvoice.count({ where: { tenantId } }),
          ]);
          return { leads, contacts, invoices };
        }
        case ADDON_SLUGS.ACCOUNTING: {
          const [accounts, journalEntries] = await Promise.all([
            this.prisma.accountingAccount.count({ where: { tenantId } }),
            this.prisma.accountingJournalEntry.count({ where: { tenantId } }),
          ]);
          return { accounts, journalEntries };
        }
        case ADDON_SLUGS.PROPERTIES: {
          const [properties, listings] = await Promise.all([
            this.prisma.property.count({ where: { tenantId } }),
            this.prisma.propertyListing.count({ where: { tenantId } }),
          ]);
          return { properties, listings };
        }
        case ADDON_SLUGS.TENANCY: {
          const leases = await this.prisma.lease.count({ where: { tenantId } });
          return { leases };
        }
        case ADDON_SLUGS.OWNERSHIP: {
          const owners = await this.prisma.owner.count({
            where: { tenantId, deletedAt: null },
          });
          return { owners };
        }
        case ADDON_SLUGS.AGENTS: {
          const agents = await this.prisma.propertyAgent.count({
            where: { tenantId },
          });
          return { agents };
        }
        case ADDON_SLUGS.PROJECTS: {
          const [projects, tasks] = await Promise.all([
            this.prisma.project.count({ where: { tenantId } }),
            this.prisma.projectTask.count({ where: { tenantId } }),
          ]);
          return { projects, tasks };
        }
        case ADDON_SLUGS.WORKFLOW: {
          const [requests, pending] = await Promise.all([
            this.prisma.workflowRequest.count({ where: { tenantId } }),
            this.prisma.workflowRequest.count({
              where: { tenantId, status: 'pending_approval' },
            }),
          ]);
          return { requests, pending };
        }
        case ADDON_SLUGS.CALENDAR: {
          const events = await this.prisma.calendarEntry.count({
            where: { tenantId },
          });
          return { events };
        }
        case ADDON_SLUGS.CHAT: {
          const rooms = await this.prisma.chatRoom.count({
            where: { tenantId },
          });
          return { rooms };
        }
        case ADDON_SLUGS.MEMO: {
          const memos = await this.prisma.officeMemo.count({
            where: { tenantId },
          });
          return { memos };
        }
        case ADDON_SLUGS.BULK_SMS: {
          const messages = await this.prisma.bulkSmsMessage.count({
            where: { tenantId },
          });
          return { messages };
        }
        case ADDON_SLUGS.LOGISTICS: {
          const shipments = await this.prisma.logisticsShipment.count({
            where: { tenantId },
          });
          return { shipments };
        }
        case ADDON_SLUGS.MEDIA: {
          const files = await this.prisma.tenantMediaFile.count({
            where: { tenantId },
          });
          return { files };
        }
        case ADDON_SLUGS.CONTENT_CREATOR: {
          const posts = await this.prisma.creatorPost.count({
            where: { tenantId },
          });
          return { posts };
        }
        case ADDON_SLUGS.AI_ASSISTANT: {
          const conversations = await this.prisma.aiConversation.count({
            where: { tenantId },
          });
          return { conversations };
        }
        default:
          return {};
      }
    } catch {
      return {};
    }
  }
}

function defaultLast30Days(): ReportsAnalyticsQuery {
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - 29);
  return { dateFrom: toYmdLocal(from), dateTo: toYmdLocal(to) };
}

function resolveSelectedModules(
  modulesCsv: string | undefined,
  available: Array<{ slug: string }>,
): string[] {
  const availableSlugs = available.map((item) => item.slug);
  if (!modulesCsv?.trim()) return availableSlugs;
  const requested = modulesCsv
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  const selected = requested.filter((slug) => availableSlugs.includes(slug));
  if (selected.length === 0) {
    throw new BadRequestException(
      'None of the selected modules are active for this tenant',
    );
  }
  return selected;
}

function resolveDayBounds(dateFrom: string, dateTo: string) {
  return {
    from: new Date(`${dateFrom}T00:00:00.000Z`),
    to: new Date(`${dateTo}T23:59:59.999Z`),
  };
}

function enumerateDays(dateFrom: string, dateTo: string): string[] {
  const days: string[] = [];
  const cursor = new Date(`${dateFrom}T00:00:00.000Z`);
  const end = new Date(`${dateTo}T00:00:00.000Z`);
  while (cursor <= end) {
    days.push(toYmdUtc(cursor));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return days;
}

function toYmdUtc(date: Date) {
  return date.toISOString().slice(0, 10);
}

function toYmdLocal(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatIsoToNg(iso: string) {
  const [year, month, day] = iso.slice(0, 10).split('-');
  if (!year || !month || !day) return iso;
  return `${day}/${month}/${year}`;
}

function formatCount(value: number) {
  return new Intl.NumberFormat('en-NG').format(value);
}

function uniqueMetricHeaders(
  modules: ReportsAnalyticsDto['moduleTotals'],
): Array<{ key: string; label: string }> {
  const seen = new Map<string, string>();
  for (const module of modules) {
    for (const metric of module.metrics) {
      if (!seen.has(metric.key)) seen.set(metric.key, metric.label);
    }
  }
  return [...seen.entries()].map(([key, label]) => ({ key, label }));
}
