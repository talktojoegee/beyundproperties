import { Injectable, OnModuleInit } from '@nestjs/common';
import { Prisma, PrismaService } from '@saas/database';
import {
  GeneratePlatformReportInput,
  PlatformReportType,
} from '@saas/validation';
import { PlatformBillingService } from './platform-billing.service';
import { PlatformOpsService } from './platform-ops.service';
import { PlatformSettingsService } from './platform-settings.service';
import { PlatformUsersService } from './platform-users.service';
import { ensurePlatformControlRbac } from './platform-rbac.bootstrap';
import { buildPlatformReportPdf } from '../reports/platform-report-pdf.builder';
import { buildPlatformReportXlsx } from '../reports/platform-report-xlsx.builder';
import {
  ReportDocument,
  ReportTable,
  createdAtInRange,
  formatCount,
  formatLagosDate,
  formatLagosDateTime,
  formatMoney,
  resolveReportRange,
  slugifyFilename,
  stampForFilename,
} from '../reports/platform-report.document';

const EXCEL_CAP = 10_000;

const CATALOG: Array<{
  type: PlatformReportType;
  title: string;
  description: string;
  includes: string[];
  windowed: boolean;
}> = [
  {
    type: 'executive',
    title: 'Executive snapshot',
    description:
      'Board-ready summary of workspaces, money, people, and whether the platform is actually up.',
    includes: [
      'Tenant mix and catalog MRR',
      'Identity and session health',
      'Live dependency status',
      'Top workspaces by people',
    ],
    windowed: true,
  },
  {
    type: 'tenants',
    title: 'Tenant directory',
    description:
      'Every workspace on the platform — status, owner, seats, addons, and catalog MRR.',
    includes: [
      'Workspace status',
      'Owner email',
      'Seat and addon counts',
      'Catalog MRR',
    ],
    windowed: false,
  },
  {
    type: 'billing',
    title: 'Billing ledger',
    description:
      'Commercial entitlements: addon, rail, period, and collection status.',
    includes: [
      'Paid and trial mix',
      'Provider split',
      'Period dates',
      'At-risk subscriptions',
    ],
    windowed: false,
  },
  {
    type: 'users',
    title: 'User directory',
    description:
      'Tenant people across the platform — identity proof, workspace, and last login.',
    includes: [
      'Verified email',
      'Primary workspace',
      'Owner flag',
      'Last login',
    ],
    windowed: false,
  },
  {
    type: 'auth',
    title: 'Authentication activity',
    description:
      'Sign-in attempts in the selected window — successes, failures, and noisy IPs.',
    includes: [
      'Success vs failure mix',
      'Failure reasons',
      'Masked source IPs',
    ],
    windowed: true,
  },
  {
    type: 'ops',
    title: 'API operations',
    description:
      'Recorded request volume, error rates, hottest routes, and recent failures.',
    includes: [
      'Request and error counts',
      'Hottest endpoints',
      'Recent 5xx/4xx rows',
    ],
    windowed: true,
  },
  {
    type: 'admins',
    title: 'Control Centre operators',
    description:
      'Platform admins who can sign into this console — roles, status, last login.',
    includes: ['Assigned roles', 'Account status', 'Session count'],
    windowed: false,
  },
  {
    type: 'studio',
    title: 'Creative Studio P&L',
    description:
      'Generation volume by studio, credit liability owed to users, usage burn, and margin vs provider cost.',
    includes: [
      'Image / Video / Music volume',
      'Credits used, refunded, and still owed',
      'Credit pack purchases in the window',
      'Estimated credit liability in catalog currency',
      'Provider COGS vs credit revenue margin',
    ],
    windowed: true,
  },
  {
    type: 'addon_sales',
    title: 'Addon sales performance',
    description:
      'What sold in the window — installs, renewals, catalog revenue by product, and who’s converting.',
    includes: [
      'Checkout and renewal periods',
      'Catalog revenue by addon',
      'Paid vs trial mix',
      'Top workspaces by addon spend',
    ],
    windowed: true,
  },
];

function decimalToNumber(value: { toString(): string } | number | null) {
  if (value == null) return 0;
  const parsed = Number(typeof value === 'number' ? value : value.toString());
  return Number.isFinite(parsed) ? parsed : 0;
}

function displayName(
  firstName: string | null | undefined,
  lastName: string | null | undefined,
  email: string,
) {
  return [firstName, lastName].filter(Boolean).join(' ').trim() || email;
}

function maskIp(ip: string | null | undefined) {
  if (!ip) return '—';
  if (ip === '::1' || ip === '127.0.0.1' || ip.endsWith('127.0.0.1')) {
    return 'local';
  }
  const parts = ip.split('.');
  if (parts.length === 4) {
    return `${parts[0]}.${parts[1]}.*.*`;
  }
  if (ip.includes(':')) {
    const chunks = ip.split(':').filter(Boolean);
    return chunks.length >= 2 ? `${chunks[0]}:${chunks[1]}:*:*` : ip;
  }
  return ip;
}

@Injectable()
export class PlatformReportsService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: PlatformSettingsService,
    private readonly billing: PlatformBillingService,
    private readonly users: PlatformUsersService,
    private readonly ops: PlatformOpsService,
  ) {}

  async onModuleInit() {
    await ensurePlatformControlRbac(this.prisma);
  }

  catalog() {
    return CATALOG.map((item) => ({
      ...item,
      formats: ['pdf', 'xlsx'] as const,
      windows: item.windowed ? (['7d', '30d', '90d'] as const) : [],
    }));
  }

  async generate(input: GeneratePlatformReportInput, actorId: string) {
    const settings = await this.settings.get();
    const actor = await this.prisma.adminUser.findUnique({
      where: { id: actorId },
      select: { email: true, firstName: true, lastName: true },
    });
    const generatedBy = actor
      ? displayName(actor.firstName, actor.lastName, actor.email)
      : actorId;
    const document = await this.buildDocument(input, generatedBy, {
      name: settings.name,
      currency: settings.defaultCurrency,
      timezone: settings.defaultTimezone,
    });

    const stamp = stampForFilename(document.generatedAt);
    const base = `${slugifyFilename(settings.name)}-${input.type}-${stamp}`;

    if (input.format === 'xlsx') {
      const buffer = await buildPlatformReportXlsx(document);
      return {
        filename: `${base}.xlsx`,
        contentType:
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        payload: buffer.toString('base64'),
      };
    }

    const buffer = await buildPlatformReportPdf(document);
    return {
      filename: `${base}.pdf`,
      contentType: 'application/pdf',
      payload: buffer.toString('base64'),
    };
  }

  async preview(
    input: {
      type: PlatformReportType;
      window: '7d' | '30d' | '90d';
      dateFrom?: string;
      dateTo?: string;
    },
    actorId: string,
  ) {
    const settings = await this.settings.get();
    const actor = await this.prisma.adminUser.findUnique({
      where: { id: actorId },
      select: { email: true, firstName: true, lastName: true },
    });
    const generatedBy = actor
      ? displayName(actor.firstName, actor.lastName, actor.email)
      : actorId;
    const document = await this.buildDocument(
      {
        type: input.type,
        format: 'pdf',
        window: input.window,
        dateFrom: input.dateFrom,
        dateTo: input.dateTo,
      },
      generatedBy,
      {
        name: settings.name,
        currency: settings.defaultCurrency,
        timezone: settings.defaultTimezone,
      },
    );

    return {
      type: input.type,
      title: document.title,
      subtitle: document.subtitle,
      platformName: document.platformName,
      generatedAt: document.generatedAt.toISOString(),
      generatedBy: document.generatedBy,
      timezone: document.timezone,
      windowLabel: document.windowLabel,
      dateRange: document.dateRange,
      confidential: document.confidential ?? true,
      kpis: document.kpis,
      notes: document.notes ?? [],
      tables: document.tables.map((table) => ({
        title: table.title,
        columns: table.columns,
        rows: table.rows,
        truncated: table.truncated ?? null,
      })),
      charts: this.buildPreviewCharts(input.type, document),
    };
  }

  private buildPreviewCharts(
    type: PlatformReportType,
    document: ReportDocument,
  ): Array<{
    id: string;
    title: string;
    kind: 'bars' | 'columns' | 'mix';
    items: Array<{
      label: string;
      value: number;
      display?: string;
      hint?: string;
      tone?: 'healthy' | 'degraded' | 'down' | 'planned';
    }>;
  }> {
    const charts: Array<{
      id: string;
      title: string;
      kind: 'bars' | 'columns' | 'mix';
      items: Array<{
        label: string;
        value: number;
        display?: string;
        hint?: string;
        tone?: 'healthy' | 'degraded' | 'down' | 'planned';
      }>;
    }> = [];

    const findTable = (titlePart: string) =>
      document.tables.find((table) =>
        table.title.toLowerCase().includes(titlePart.toLowerCase()),
      );

    if (type === 'studio') {
      const volume = findTable('volume by studio');
      if (volume) {
        charts.push({
          id: 'studio-jobs',
          title: 'Generations by studio',
          kind: 'columns',
          items: volume.rows.map((row) => ({
            label: String(row['studio'] ?? ''),
            value: Number(row['jobs'] ?? 0),
            display: String(row['jobs'] ?? 0),
            hint: `${row['completed'] ?? 0} completed · ${row['failed'] ?? 0} failed`,
          })),
        });
        charts.push({
          id: 'studio-margin',
          title: 'Estimated margin by studio',
          kind: 'bars',
          items: volume.rows.map((row) => ({
            label: String(row['studio'] ?? ''),
            value: Math.max(0, Number(row['margin'] ?? 0)),
            display: String(row['margin'] ?? 0),
            hint: `Revenue ${row['revenue'] ?? 0} · COGS ≈${row['cogs'] ?? 0}`,
          })),
        });
        charts.push({
          id: 'studio-outcome',
          title: 'Completion mix',
          kind: 'mix',
          items: [
            {
              label: 'Completed',
              value: volume.rows.reduce(
                (sum, row) => sum + Number(row['completed'] ?? 0),
                0,
              ),
              tone: 'healthy',
            },
            {
              label: 'Failed',
              value: volume.rows.reduce(
                (sum, row) => sum + Number(row['failed'] ?? 0),
                0,
              ),
              tone: 'down',
            },
          ],
        });
      }
    }

    if (type === 'addon_sales') {
      const byAddon = findTable('revenue by addon');
      if (byAddon) {
        charts.push({
          id: 'addon-revenue',
          title: 'Catalog revenue by addon',
          kind: 'bars',
          items: byAddon.rows.slice(0, 8).map((row) => ({
            label: String(row['addon'] ?? row['slug'] ?? ''),
            value: Number(row['revenue'] ?? 0),
            display: String(row['revenue'] ?? 0),
            hint: `${row['events'] ?? 0} sales events`,
          })),
        });
      }
      const byTenant = findTable('top workspaces');
      if (byTenant) {
        charts.push({
          id: 'addon-tenants',
          title: 'Top workspaces by spend',
          kind: 'columns',
          items: byTenant.rows.slice(0, 8).map((row) => ({
            label: String(row['tenant'] ?? row['slug'] ?? ''),
            value: Number(row['revenue'] ?? 0),
            display: String(row['revenue'] ?? 0),
            hint: `${row['events'] ?? 0} events`,
          })),
        });
      }
      const checkout = document.kpis.find((kpi) => /checkout/i.test(kpi.label));
      const renew = document.kpis.find((kpi) => /renew/i.test(kpi.label));
      if (checkout || renew) {
        charts.push({
          id: 'addon-source-mix',
          title: 'Checkout vs renewal mix',
          kind: 'mix',
          items: [
            {
              label: 'Checkouts',
              value:
                Number(String(checkout?.value ?? '0').replace(/,/g, '')) || 0,
              tone: 'healthy',
            },
            {
              label: 'Renewals',
              value: Number(String(renew?.value ?? '0').replace(/,/g, '')) || 0,
              tone: 'planned',
            },
          ],
        });
      }
    }

    if (type === 'executive' || type === 'billing') {
      const noteMix = document.notes?.find((note) =>
        note.toLowerCase().includes('tenant mix'),
      );
      if (noteMix) {
        const pick = (label: string) => {
          const match = noteMix.match(new RegExp(`${label}\\s+([\\d,]+)`, 'i'));
          return match ? Number(match[1].replace(/,/g, '')) : 0;
        };
        charts.push({
          id: 'tenant-mix',
          title: 'Workspace status mix',
          kind: 'mix',
          items: (
            [
              { label: 'Active', value: pick('active'), tone: 'healthy' },
              { label: 'Trial', value: pick('trial'), tone: 'planned' },
              {
                label: 'Suspended',
                value: pick('suspended'),
                tone: 'degraded',
              },
              { label: 'Cancelled', value: pick('cancelled'), tone: 'down' },
            ] as const
          ).filter((item) => item.value > 0),
        });
      }
    }

    if (type === 'auth') {
      const success = document.kpis.find((kpi) => /success/i.test(kpi.label));
      const fail = document.kpis.find((kpi) => /fail/i.test(kpi.label));
      if (success || fail) {
        charts.push({
          id: 'auth-mix',
          title: 'Sign-in outcomes',
          kind: 'mix',
          items: [
            {
              label: 'Success',
              value:
                Number(String(success?.value ?? '0').replace(/,/g, '')) || 0,
              tone: 'healthy',
            },
            {
              label: 'Failed',
              value: Number(String(fail?.value ?? '0').replace(/,/g, '')) || 0,
              tone: 'down',
            },
          ],
        });
      }
    }

    if (charts.length === 0) {
      for (const table of document.tables.slice(0, 2)) {
        const numericKeys = table.columns
          .map((column) => column.key)
          .filter((key) =>
            table.rows.some((row) => typeof row[key] === 'number'),
          );
        const labelKey =
          table.columns.find((column) =>
            table.rows.some((row) => typeof row[column.key] === 'string'),
          )?.key ?? table.columns[0]?.key;
        const valueKey = numericKeys[0];
        if (!labelKey || !valueKey) continue;
        charts.push({
          id: `table-${table.title}`,
          title: table.title,
          kind: 'bars',
          items: table.rows.slice(0, 10).map((row) => ({
            label: String(row[labelKey] ?? '—'),
            value: Number(row[valueKey] ?? 0),
            display: String(row[valueKey] ?? 0),
          })),
        });
      }
    }

    return charts.filter((chart) => chart.items.some((item) => item.value > 0));
  }

  private async buildDocument(
    input: GeneratePlatformReportInput,
    generatedBy: string,
    platform: { name: string; currency: string; timezone: string },
  ): Promise<ReportDocument> {
    const range = resolveReportRange(input);
    const catalogItem = CATALOG.find((item) => item.type === input.type);

    const base = {
      platformName: platform.name,
      generatedAt: new Date(),
      generatedBy,
      timezone: platform.timezone,
      windowLabel: range.windowLabel,
      dateRange: range.dateRange,
      confidential: true as const,
      subtitle: catalogItem?.description ?? '',
    };

    switch (input.type) {
      case 'executive':
        return this.executive(base, platform, range.since, range.until);
      case 'tenants':
        return this.tenants(base, platform);
      case 'billing':
        return this.billingLedger(base, platform);
      case 'users':
        return this.userDirectory(base);
      case 'auth':
        return this.authActivity(base, range.since, range.until);
      case 'ops':
        return this.opsTraffic(base, range.since, range.until);
      case 'admins':
        return this.adminDirectory(base);
      case 'studio':
        return this.studioPandL(base, platform, range.since, range.until);
      case 'addon_sales':
        return this.addonSales(base, platform, range.since, range.until);
    }
  }

  private async executive(
    base: Omit<ReportDocument, 'title' | 'kpis' | 'tables' | 'notes'>,
    platform: { currency: string },
    since: Date,
    until: Date,
  ): Promise<ReportDocument> {
    const [billing, people, health, tenantCounts, newTenants, topTenants] =
      await Promise.all([
        this.billing.overview(),
        this.users.overview(),
        this.ops.health(),
        this.prisma.tenant.groupBy({
          by: ['status'],
          where: { deletedAt: null },
          _count: { _all: true },
        }),
        this.prisma.tenant.count({
          where: {
            deletedAt: null,
            createdAt: createdAtInRange(since, until),
          },
        }),
        this.prisma.tenant.findMany({
          where: { deletedAt: null },
          take: 15,
          orderBy: { createdAt: 'desc' },
          select: {
            name: true,
            slug: true,
            status: true,
            createdAt: true,
            _count: {
              select: {
                memberships: { where: { deletedAt: null } },
              },
            },
          },
        }),
      ]);

    const statusCount = Object.fromEntries(
      tenantCounts.map((row) => [row.status, row._count._all]),
    ) as Record<string, number>;
    const totalTenants = Object.values(statusCount).reduce(
      (sum, n) => sum + n,
      0,
    );

    return {
      ...base,
      title: 'Executive snapshot',
      kpis: [
        { label: 'Workspaces', value: formatCount(totalTenants) },
        {
          label: 'Catalog MRR',
          value: formatMoney(billing.kpis.mrr, platform.currency),
        },
        { label: 'People', value: formatCount(people.kpis.totalUsers) },
        { label: 'Online now', value: formatCount(people.kpis.onlineNow) },
        { label: 'Platform health', value: health.overall },
        { label: 'API success (24h)', value: `${health.kpis.successRate24h}%` },
        {
          label: `New workspaces (${base.windowLabel.toLowerCase()})`,
          value: formatCount(newTenants),
        },
        {
          label: 'Failed logins (24h)',
          value: formatCount(people.kpis.failedLogins24h),
        },
      ],
      notes: [
        `Tenant mix: ${formatCount(statusCount.active ?? 0)} active, ${formatCount(statusCount.trial ?? 0)} trial, ${formatCount(statusCount.suspended ?? 0)} suspended, ${formatCount(statusCount.cancelled ?? 0)} cancelled.`,
        health.issues.length
          ? `${health.issues.length} live issue${health.issues.length === 1 ? '' : 's'} on the ops desk.`
          : 'No derived ops issues at generation time.',
        'MRR is catalog list price of paid addons, not cash collected.',
      ],
      tables: [
        {
          title: 'Dependency status',
          columns: [
            { key: 'name', header: 'Service', width: 1.4 },
            { key: 'status', header: 'Status', width: 1 },
            { key: 'metric', header: 'Signal', width: 1.4 },
            { key: 'detail', header: 'Detail', width: 2.2 },
          ],
          rows: health.services.map((row) => ({
            name: row.name,
            status: row.status,
            metric: row.metric,
            detail: row.detail,
          })),
        },
        {
          title: 'Newest workspaces',
          columns: [
            { key: 'name', header: 'Workspace', width: 1.6 },
            { key: 'slug', header: 'Slug', width: 1.2 },
            { key: 'status', header: 'Status', width: 0.8 },
            { key: 'seats', header: 'Seats', width: 0.7, align: 'right' },
            { key: 'created', header: 'Created', width: 1 },
          ],
          rows: topTenants.map((row) => ({
            name: row.name,
            slug: row.slug,
            status: row.status,
            seats: row._count.memberships,
            created: formatLagosDate(row.createdAt),
          })),
        },
      ],
    };
  }

  private async tenants(
    base: Omit<ReportDocument, 'title' | 'kpis' | 'tables' | 'notes'>,
    platform: { currency: string },
  ): Promise<ReportDocument> {
    const tenants = await this.prisma.tenant.findMany({
      where: { deletedAt: null },
      orderBy: { name: 'asc' },
      take: EXCEL_CAP,
      include: {
        memberships: {
          where: { isOwner: true, deletedAt: null },
          take: 1,
          select: { user: { select: { email: true } } },
        },
        _count: {
          select: {
            memberships: { where: { deletedAt: null } },
            addons: { where: { status: { in: ['active', 'trial', 'grace'] } } },
          },
        },
      },
    });
    const total = await this.prisma.tenant.count({
      where: { deletedAt: null },
    });
    const mrrByTenant = await this.mrrByTenantIds(tenants.map((row) => row.id));
    const statusMix: Record<
      'active' | 'trial' | 'suspended' | 'cancelled',
      number
    > = {
      active: 0,
      trial: 0,
      suspended: 0,
      cancelled: 0,
    };
    let mrr = 0;
    for (const row of tenants) {
      if (row.status in statusMix) {
        statusMix[row.status] += 1;
      }
      mrr += mrrByTenant.get(row.id) ?? 0;
    }

    return {
      ...base,
      title: 'Tenant directory',
      kpis: [
        { label: 'Workspaces', value: formatCount(total) },
        { label: 'Active', value: formatCount(statusMix.active) },
        { label: 'Trial', value: formatCount(statusMix.trial) },
        { label: 'Catalog MRR', value: formatMoney(mrr, platform.currency) },
      ],
      tables: [
        this.capTable({
          title: 'Workspaces',
          columns: [
            { key: 'name', header: 'Workspace', width: 1.6 },
            { key: 'slug', header: 'Slug', width: 1.2 },
            { key: 'status', header: 'Status', width: 0.8 },
            { key: 'owner', header: 'Owner', width: 1.6 },
            { key: 'seats', header: 'Seats', width: 0.6, align: 'right' },
            { key: 'addons', header: 'Addons', width: 0.6, align: 'right' },
            { key: 'mrr', header: 'MRR', width: 0.9, align: 'right' },
            { key: 'created', header: 'Created', width: 0.9 },
          ],
          rows: tenants.map((row) => ({
            name: row.name,
            slug: row.slug,
            status: row.status,
            owner: row.memberships[0]?.user.email ?? '—',
            seats: row._count.memberships,
            addons: row._count.addons,
            mrr: formatMoney(mrrByTenant.get(row.id) ?? 0, platform.currency),
            created: formatLagosDate(row.createdAt),
          })),
          truncated: total,
        }),
      ],
    };
  }

  private async billingLedger(
    base: Omit<ReportDocument, 'title' | 'kpis' | 'tables' | 'notes'>,
    platform: { currency: string },
  ): Promise<ReportDocument> {
    const overview = await this.billing.overview();
    const ledger = await this.billing.listLedger({
      page: 1,
      limit: EXCEL_CAP,
    });

    return {
      ...base,
      title: 'Billing ledger',
      kpis: [
        {
          label: 'Catalog MRR',
          value: formatMoney(overview.kpis.mrr, platform.currency),
        },
        {
          label: 'Paid seats',
          value: formatCount(overview.kpis.paidSubscriptions),
        },
        {
          label: 'Live entitlements',
          value: formatCount(overview.kpis.liveEntitlements),
        },
        { label: 'At risk', value: formatCount(overview.kpis.atRisk) },
      ],
      notes: [
        `Mix: ${overview.mix.active} active, ${overview.mix.trial} trial, ${overview.mix.expired} expired, ${overview.mix.cancelled} cancelled.`,
        'Amounts are catalog list prices in the display currency — not settlement currency.',
      ],
      tables: [
        this.capTable({
          title: 'Entitlements',
          columns: [
            { key: 'tenant', header: 'Workspace', width: 1.4 },
            { key: 'addon', header: 'Addon', width: 1.4 },
            { key: 'status', header: 'Status', width: 0.8 },
            { key: 'provider', header: 'Rail', width: 0.8 },
            { key: 'amount', header: 'Amount', width: 0.9, align: 'right' },
            { key: 'start', header: 'Period start', width: 1 },
            { key: 'end', header: 'Period end', width: 1 },
          ],
          rows: ledger.data.map((row) => ({
            tenant: row.tenantName,
            addon: row.addonName,
            status: row.status,
            provider: row.provider ?? '—',
            amount: row.isCore
              ? 'Core'
              : formatMoney(row.amount, platform.currency),
            start: formatLagosDate(row.periodStartsAt),
            end: formatLagosDate(row.periodEndsAt),
          })),
          truncated: ledger.meta.total,
        }),
      ],
    };
  }

  private async userDirectory(
    base: Omit<ReportDocument, 'title' | 'kpis' | 'tables' | 'notes'>,
  ): Promise<ReportDocument> {
    const overview = await this.users.overview();
    const listed = await this.users.listUsers({
      page: 1,
      limit: EXCEL_CAP,
      sort: 'lastLogin',
    });

    return {
      ...base,
      title: 'User directory',
      kpis: [
        { label: 'Accounts', value: formatCount(overview.kpis.totalUsers) },
        { label: 'Verified', value: formatCount(overview.kpis.verifiedUsers) },
        { label: 'Online now', value: formatCount(overview.kpis.onlineNow) },
        {
          label: 'Failed logins (24h)',
          value: formatCount(overview.kpis.failedLogins24h),
        },
      ],
      tables: [
        this.capTable({
          title: 'People',
          columns: [
            { key: 'name', header: 'Name', width: 1.4 },
            { key: 'email', header: 'Email', width: 1.8 },
            { key: 'tenant', header: 'Workspace', width: 1.4 },
            { key: 'identity', header: 'Identity', width: 0.9 },
            { key: 'role', header: 'Seat', width: 0.7 },
            { key: 'lastLogin', header: 'Last login', width: 1.1 },
          ],
          rows: listed.data.map((row) => ({
            name: row.name,
            email: row.email,
            tenant: row.tenantName ?? '—',
            identity: row.emailVerified ? 'Verified' : 'Unverified',
            role: row.isOwner ? 'Owner' : 'Member',
            lastLogin: formatLagosDateTime(row.lastLoginAt),
          })),
          truncated: listed.meta.total,
        }),
      ],
    };
  }

  private async authActivity(
    base: Omit<ReportDocument, 'title' | 'kpis' | 'tables' | 'notes'>,
    since: Date,
    until: Date,
  ): Promise<ReportDocument> {
    const where: Prisma.AuthAttemptWhereInput = {
      createdAt: createdAtInRange(since, until),
    };
    const [total, success, failed, rows, reasons] = await Promise.all([
      this.prisma.authAttempt.count({ where }),
      this.prisma.authAttempt.count({ where: { ...where, success: true } }),
      this.prisma.authAttempt.count({ where: { ...where, success: false } }),
      this.prisma.authAttempt.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: EXCEL_CAP,
        select: {
          email: true,
          success: true,
          reason: true,
          ipAddress: true,
          createdAt: true,
        },
      }),
      this.prisma.authAttempt.groupBy({
        by: ['reason'],
        where: { ...where, success: false },
        _count: { _all: true },
      }),
    ]);

    return {
      ...base,
      title: 'Authentication activity',
      kpis: [
        { label: 'Attempts', value: formatCount(total) },
        { label: 'Signed in', value: formatCount(success) },
        { label: 'Failed', value: formatCount(failed) },
        {
          label: 'Success rate',
          value: total ? `${Math.round((success / total) * 100)}%` : '—',
        },
      ],
      notes: reasons
        .sort((a, b) => b._count._all - a._count._all)
        .slice(0, 4)
        .map(
          (row) =>
            `${formatCount(row._count._all)} failed as ${row.reason ?? 'unknown'}`,
        ),
      tables: [
        this.capTable({
          title: 'Attempts',
          columns: [
            { key: 'when', header: 'When', width: 1.2 },
            { key: 'email', header: 'Email', width: 1.8 },
            { key: 'result', header: 'Result', width: 0.8 },
            { key: 'detail', header: 'Detail', width: 1.6 },
            { key: 'ip', header: 'IP', width: 1 },
          ],
          rows: rows.map((row) => ({
            when: formatLagosDateTime(row.createdAt),
            email: row.email,
            result: row.success ? 'Login' : 'Failed',
            detail: row.success
              ? 'Signed in'
              : row.reason === 'invalid_credentials'
                ? 'Invalid credentials'
                : row.reason === 'no_membership'
                  ? 'No workspace membership'
                  : 'Unknown account',
            ip: maskIp(row.ipAddress),
          })),
          truncated: total,
        }),
      ],
    };
  }

  private async opsTraffic(
    base: Omit<ReportDocument, 'title' | 'kpis' | 'tables' | 'notes'>,
    since: Date,
    until: Date,
  ): Promise<ReportDocument> {
    const where: Prisma.ApiRequestLogWhereInput = {
      createdAt: createdAtInRange(since, until),
    };
    const [total, errors, sample, endpoints] = await Promise.all([
      this.prisma.apiRequestLog.count({ where }),
      this.prisma.apiRequestLog.count({
        where: { ...where, statusCode: { gte: 400 } },
      }),
      this.prisma.apiRequestLog.findMany({
        where: { ...where, statusCode: { gte: 400 } },
        orderBy: { createdAt: 'desc' },
        take: EXCEL_CAP,
        select: {
          method: true,
          path: true,
          statusCode: true,
          durationMs: true,
          tenantSlug: true,
          createdAt: true,
        },
      }),
      this.prisma.apiRequestLog.groupBy({
        by: ['method', 'path'],
        where,
        _count: { _all: true },
        _avg: { durationMs: true },
      }),
    ]);

    return {
      ...base,
      title: 'API operations',
      kpis: [
        { label: 'Requests', value: formatCount(total) },
        { label: 'Client/server errors', value: formatCount(errors) },
        {
          label: 'Success rate',
          value: total
            ? `${Math.round(((total - errors) / total) * 100)}%`
            : '—',
        },
        { label: 'Error rows exported', value: formatCount(sample.length) },
      ],
      notes: [
        'Control Centre health polls are excluded from request logs, so this is tenant and API traffic, not the ops desk measuring itself.',
      ],
      tables: [
        {
          title: 'Hottest routes',
          columns: [
            { key: 'method', header: 'Method', width: 0.7 },
            { key: 'path', header: 'Path', width: 2.4 },
            { key: 'count', header: 'Requests', width: 0.8, align: 'right' },
            { key: 'avg', header: 'Avg ms', width: 0.8, align: 'right' },
          ],
          rows: [...endpoints]
            .sort((a, b) => b._count._all - a._count._all)
            .slice(0, 25)
            .map((row) => ({
              method: row.method,
              path: row.path,
              count: row._count._all,
              avg: Math.round(row._avg.durationMs ?? 0),
            })),
        },
        this.capTable({
          title: 'Recent errors',
          columns: [
            { key: 'when', header: 'When', width: 1.2 },
            { key: 'method', header: 'Method', width: 0.7 },
            { key: 'path', header: 'Path', width: 2 },
            { key: 'status', header: 'Status', width: 0.7, align: 'right' },
            { key: 'ms', header: 'ms', width: 0.6, align: 'right' },
            { key: 'tenant', header: 'Tenant', width: 1 },
          ],
          rows: sample.map((row) => ({
            when: formatLagosDateTime(row.createdAt),
            method: row.method,
            path: row.path,
            status: row.statusCode,
            ms: row.durationMs,
            tenant: row.tenantSlug ?? '—',
          })),
          truncated: errors,
        }),
      ],
    };
  }

  private async adminDirectory(
    base: Omit<ReportDocument, 'title' | 'kpis' | 'tables' | 'notes'>,
  ): Promise<ReportDocument> {
    const [rows, active, suspended] = await Promise.all([
      this.prisma.adminUser.findMany({
        orderBy: { createdAt: 'asc' },
        include: {
          roles: { include: { role: { select: { name: true } } } },
          _count: { select: { sessions: true } },
        },
      }),
      this.prisma.adminUser.count({ where: { status: 'active' } }),
      this.prisma.adminUser.count({ where: { status: 'suspended' } }),
    ]);

    return {
      ...base,
      title: 'Control Centre operators',
      kpis: [
        { label: 'Operators', value: formatCount(rows.length) },
        { label: 'Active', value: formatCount(active) },
        { label: 'Suspended', value: formatCount(suspended) },
      ],
      tables: [
        {
          title: 'Operators',
          columns: [
            { key: 'name', header: 'Name', width: 1.4 },
            { key: 'email', header: 'Email', width: 1.8 },
            { key: 'role', header: 'Role', width: 1.4 },
            { key: 'status', header: 'Status', width: 0.8 },
            { key: 'sessions', header: 'Sessions', width: 0.7, align: 'right' },
            { key: 'lastLogin', header: 'Last login', width: 1.2 },
          ],
          rows: rows.map((row) => ({
            name: displayName(row.firstName, row.lastName, row.email),
            email: row.email,
            role:
              row.roles.map((item) => item.role.name).join(', ') ||
              'Unassigned',
            status: row.status,
            sessions: row._count.sessions,
            lastLogin: formatLagosDateTime(row.lastLoginAt),
          })),
        },
      ],
    };
  }

  private async getUsdToLocalRate(): Promise<number> {
    try {
      const row = await this.prisma.platformEnvVariable.findUnique({
        where: { key: 'USD_NGN_RATE' },
      });
      if (row?.value) {
        const parsed = Number(row.value);
        if (parsed > 0 && Number.isFinite(parsed)) return parsed;
      }
    } catch {
      // table may not exist yet
    }
    return 1600;
  }

  private async studioPandL(
    base: Omit<ReportDocument, 'title' | 'kpis' | 'tables' | 'notes'>,
    platform: { currency: string },
    since: Date,
    until: Date,
  ): Promise<ReportDocument> {
    const createdAt = createdAtInRange(since, until);
    const [
      jobs,
      balances,
      packs,
      purchases,
      deductions,
      refunds,
      purchaseRows,
    ] = await Promise.all([
      this.prisma.creatorGenerationJob.findMany({
        where: { createdAt },
        select: {
          domain: true,
          status: true,
          creditsCharged: true,
          createdAt: true,
          completedAt: true,
          tenant: { select: { name: true, slug: true } },
          registryEntry: {
            select: {
              displayName: true,
              creditsPerGen: true,
              providerCostUsd: true,
            },
          },
        },
        take: EXCEL_CAP,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.aiCreditBalance.findMany({
        select: { balance: true, totalUsed: true, totalPurchased: true },
      }),
      this.prisma.aiCreditPack.findMany({
        where: { isActive: true },
        select: { credits: true, bonusCredits: true, price: true },
      }),
      this.prisma.aiCreditTransaction.aggregate({
        where: { type: 'purchase', createdAt },
        _sum: { amount: true },
        _count: { _all: true },
      }),
      this.prisma.aiCreditTransaction.aggregate({
        where: { type: 'deduction', createdAt },
        _sum: { amount: true },
        _count: { _all: true },
      }),
      this.prisma.aiCreditTransaction.aggregate({
        where: { type: 'refund', createdAt },
        _sum: { amount: true },
        _count: { _all: true },
      }),
      this.prisma.aiCreditTransaction.findMany({
        where: { type: 'purchase', createdAt },
        orderBy: { createdAt: 'desc' },
        take: EXCEL_CAP,
        select: {
          createdAt: true,
          amount: true,
          description: true,
          packId: true,
          paymentRef: true,
          tenant: { select: { name: true, slug: true } },
        },
      }),
    ]);

    const packIds = [
      ...new Set(
        purchaseRows
          .map((row) => row.packId)
          .filter((id): id is string => Boolean(id)),
      ),
    ];
    const packLookup = new Map(
      (
        await this.prisma.aiCreditPack.findMany({
          where: { id: { in: packIds } },
          select: {
            id: true,
            name: true,
            price: true,
            currency: true,
            credits: true,
            bonusCredits: true,
          },
        })
      ).map((pack) => [pack.id, pack]),
    );

    let packCreditUnits = 0;
    let packCash = 0;
    for (const pack of packs) {
      const units =
        decimalToNumber(pack.credits) + decimalToNumber(pack.bonusCredits);
      packCreditUnits += units;
      packCash += decimalToNumber(pack.price);
    }
    const creditUnitPrice =
      packCreditUnits > 0 ? packCash / packCreditUnits : 0;

    const outstandingCredits = balances.reduce(
      (sum, row) => sum + decimalToNumber(row.balance),
      0,
    );
    const liabilityCurrency = outstandingCredits * creditUnitPrice;

    const domainStats = new Map<
      string,
      {
        total: number;
        completed: number;
        failed: number;
        credits: number;
        providerUsd: number;
      }
    >();
    for (const domain of ['Image', 'Video', 'Audio'] as const) {
      domainStats.set(domain, {
        total: 0,
        completed: 0,
        failed: 0,
        credits: 0,
        providerUsd: 0,
      });
    }

    let creditsChargedWindow = 0;
    let providerCostUsd = 0;
    let completedJobs = 0;

    for (const job of jobs) {
      const key =
        job.domain === 'Audio' || job.domain === 'Voice'
          ? 'Audio'
          : job.domain === 'Video'
            ? 'Video'
            : 'Image';
      const bucket = domainStats.get(key)!;
      bucket.total += 1;
      if (job.status === 'completed') {
        bucket.completed += 1;
        completedJobs += 1;
        const charged = decimalToNumber(job.creditsCharged);
        const estimate = decimalToNumber(job.registryEntry?.creditsPerGen);
        const credits = charged > 0 ? charged : estimate;
        bucket.credits += credits;
        creditsChargedWindow += credits;
        const cost = decimalToNumber(job.registryEntry?.providerCostUsd);
        bucket.providerUsd += cost;
        providerCostUsd += cost;
      } else if (job.status === 'failed' || job.status === 'cancelled') {
        bucket.failed += 1;
      }
    }

    const usdToLocal = await this.getUsdToLocalRate();
    const providerCostLocal = providerCostUsd * usdToLocal;
    const estimatedCreditRevenue = creditsChargedWindow * creditUnitPrice;
    const estimatedMargin = estimatedCreditRevenue - providerCostLocal;
    const creditsUsedAbs = Math.abs(decimalToNumber(deductions._sum.amount));
    const creditsRefunded = decimalToNumber(refunds._sum.amount);
    const creditsPurchased = decimalToNumber(purchases._sum.amount);
    const purchaseCount = purchases._count._all;

    const studioLabel = (domain: string) =>
      domain === 'Audio' ? 'Music / Voice' : domain;

    return {
      ...base,
      title: 'Creative Studio P&L',
      kpis: [
        {
          label: 'Generations',
          value: formatCount(jobs.length),
          colorHint: 'blue' as const,
        },
        {
          label: 'Completed',
          value: formatCount(completedJobs),
          colorHint: 'green' as const,
        },
        {
          label: 'Pack purchases',
          value: formatCount(purchaseCount),
          colorHint: 'blue' as const,
        },
        {
          label: 'Credits charged (studio)',
          value: formatCount(Number(creditsChargedWindow.toFixed(2))),
          colorHint: 'blue' as const,
        },
        {
          label: 'Credits still owed',
          value: formatCount(Number(outstandingCredits.toFixed(2))),
          colorHint: 'amber' as const,
        },
        {
          label: 'Liability (est.)',
          value: formatMoney(liabilityCurrency, platform.currency),
          colorHint: 'red' as const,
        },
        {
          label: 'Provider COGS (est.)',
          value: formatMoney(providerCostLocal, platform.currency),
          colorHint: 'red' as const,
        },
        {
          label: 'Credit revenue (est.)',
          value: formatMoney(estimatedCreditRevenue, platform.currency),
          colorHint: 'green' as const,
        },
        {
          label: 'Gross margin (est.)',
          value: formatMoney(estimatedMargin, platform.currency),
          colorHint:
            estimatedMargin >= 0 ? ('green' as const) : ('red' as const),
        },
      ],
      notes: [
        `Window credit wallet: ${formatCount(creditsPurchased)} purchased · ${formatCount(creditsUsedAbs)} deducted · ${formatCount(creditsRefunded)} refunded.`,
        `Unit credit price ≈ ${formatMoney(creditUnitPrice, platform.currency)} from active packs (price ÷ credits+bonus).`,
        `Provider COGS converted at ≈ ${formatCount(usdToLocal)} ${platform.currency}/USD (set via USD_NGN_RATE platform variable). Treat margin as directional, not audited cash.`,
        'Credits still owed = sum of live AiCreditBalance.balance across all members (deferred liability).',
      ],
      tables: [
        {
          title: 'Volume by studio',
          columns: [
            { key: 'studio', header: 'Studio', width: 1.2 },
            { key: 'jobs', header: 'Jobs', width: 0.7, align: 'right' },
            {
              key: 'completed',
              header: 'Completed',
              width: 0.9,
              align: 'right',
            },
            { key: 'failed', header: 'Failed', width: 0.7, align: 'right' },
            { key: 'credits', header: 'Credits', width: 0.9, align: 'right' },
            { key: 'cogs', header: 'COGS (est.)', width: 1, align: 'right' },
            {
              key: 'revenue',
              header: 'Rev (est.)',
              width: 1.1,
              align: 'right',
            },
            {
              key: 'margin',
              header: 'Margin (est.)',
              width: 1.1,
              align: 'right',
            },
          ],
          rows: [...domainStats.entries()].map(([domain, row]) => {
            const revenue = row.credits * creditUnitPrice;
            const cogsLocal = row.providerUsd * usdToLocal;
            return {
              studio: studioLabel(domain),
              jobs: row.total,
              completed: row.completed,
              failed: row.failed,
              credits: Number(row.credits.toFixed(2)),
              cogs: Number(cogsLocal.toFixed(2)),
              revenue: Number(revenue.toFixed(2)),
              margin: Number((revenue - cogsLocal).toFixed(2)),
            };
          }),
        },
        this.capTable({
          title: 'Credit pack purchases',
          columns: [
            { key: 'when', header: 'Purchased', width: 1.2 },
            { key: 'tenant', header: 'Workspace', width: 1.4 },
            { key: 'pack', header: 'Pack', width: 1.3 },
            { key: 'credits', header: 'Credits', width: 0.8, align: 'right' },
            { key: 'price', header: 'Pack price', width: 1, align: 'right' },
            { key: 'paymentRef', header: 'Payment ref', width: 1.3 },
          ],
          rows: purchaseRows.slice(0, 200).map((row) => {
            const pack = row.packId ? packLookup.get(row.packId) : undefined;
            const credits =
              pack != null
                ? decimalToNumber(pack.credits) +
                  decimalToNumber(pack.bonusCredits)
                : decimalToNumber(row.amount);
            return {
              when: formatLagosDateTime(row.createdAt),
              tenant: row.tenant?.name ?? '—',
              pack: pack?.name ?? row.description ?? 'Credit pack',
              credits: Number(credits.toFixed(2)),
              price:
                pack != null
                  ? formatMoney(
                      decimalToNumber(pack.price),
                      pack.currency || platform.currency,
                    )
                  : '—',
              paymentRef: row.paymentRef ?? '—',
            };
          }),
          truncated: purchaseRows.length,
        }),
        this.capTable({
          title: 'Recent generations',
          columns: [
            { key: 'when', header: 'Created', width: 1.2 },
            { key: 'tenant', header: 'Workspace', width: 1.4 },
            { key: 'studio', header: 'Studio', width: 0.9 },
            { key: 'model', header: 'Model', width: 1.4 },
            { key: 'status', header: 'Status', width: 0.9 },
            { key: 'credits', header: 'Credits', width: 0.8, align: 'right' },
            { key: 'cogs', header: 'COGS (est.)', width: 0.9, align: 'right' },
          ],
          rows: jobs.slice(0, 200).map((job) => ({
            when: formatLagosDateTime(job.createdAt),
            tenant: job.tenant?.name ?? '—',
            studio: studioLabel(
              job.domain === 'Audio' || job.domain === 'Voice'
                ? 'Audio'
                : job.domain === 'Video'
                  ? 'Video'
                  : 'Image',
            ),
            model: job.registryEntry?.displayName ?? job.domain,
            status: job.status,
            credits: Number(
              (
                decimalToNumber(job.creditsCharged) ||
                decimalToNumber(job.registryEntry?.creditsPerGen)
              ).toFixed(2),
            ),
            cogs: Number(
              (
                decimalToNumber(job.registryEntry?.providerCostUsd) * usdToLocal
              ).toFixed(2),
            ),
          })),
          truncated: jobs.length,
        }),
      ],
    };
  }

  private async addonSales(
    base: Omit<ReportDocument, 'title' | 'kpis' | 'tables' | 'notes'>,
    platform: { currency: string },
    since: Date,
    until: Date,
  ): Promise<ReportDocument> {
    const [periods, activeSubs, overview] = await Promise.all([
      this.prisma.addonSubscriptionPeriod.findMany({
        where: {
          createdAt: createdAtInRange(since, until),
          source: { in: ['checkout', 'renew', 'admin_extend'] },
        },
        orderBy: { createdAt: 'desc' },
        take: EXCEL_CAP,
        include: {
          tenant: { select: { name: true, slug: true } },
          tenantAddon: {
            select: {
              addon: {
                select: { name: true, slug: true, price: true, isCore: true },
              },
            },
          },
        },
      }),
      this.prisma.addonSubscription.count({
        where: { status: { in: ['active', 'trialing', 'past_due', 'grace'] } },
      }),
      this.billing.overview(),
    ]);

    const byAddon = new Map<
      string,
      { name: string; slug: string; events: number; revenue: number }
    >();
    const byTenant = new Map<
      string,
      { name: string; slug: string; events: number; revenue: number }
    >();

    let checkoutEvents = 0;
    let renewEvents = 0;
    let catalogRevenue = 0;

    for (const period of periods) {
      const addon = period.tenantAddon.addon;
      if (addon.isCore) continue;
      const price = decimalToNumber(addon.price);
      catalogRevenue += price;
      if (period.source === 'checkout') checkoutEvents += 1;
      else if (period.source === 'renew') renewEvents += 1;

      const addonKey = addon.slug;
      const addonRow = byAddon.get(addonKey) ?? {
        name: addon.name,
        slug: addon.slug,
        events: 0,
        revenue: 0,
      };
      addonRow.events += 1;
      addonRow.revenue += price;
      byAddon.set(addonKey, addonRow);

      const tenantKey = period.tenantId;
      const tenantRow = byTenant.get(tenantKey) ?? {
        name: period.tenant.name,
        slug: period.tenant.slug,
        events: 0,
        revenue: 0,
      };
      tenantRow.events += 1;
      tenantRow.revenue += price;
      byTenant.set(tenantKey, tenantRow);
    }

    const topAddons = [...byAddon.values()]
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 25);
    const topTenants = [...byTenant.values()]
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 25);

    return {
      ...base,
      title: 'Addon sales performance',
      kpis: [
        {
          label: 'Sales events',
          value: formatCount(periods.length),
          colorHint: 'blue' as const,
        },
        {
          label: 'Checkouts',
          value: formatCount(checkoutEvents),
          colorHint: 'green' as const,
        },
        {
          label: 'Renewals',
          value: formatCount(renewEvents),
          colorHint: 'green' as const,
        },
        {
          label: 'Catalog revenue (window)',
          value: formatMoney(catalogRevenue, platform.currency),
          colorHint: 'green' as const,
        },
        {
          label: 'Catalog MRR (live)',
          value: formatMoney(overview.kpis.mrr, platform.currency),
          colorHint: 'green' as const,
        },
        {
          label: 'Live subscriptions',
          value: formatCount(activeSubs),
          colorHint: 'blue' as const,
        },
        {
          label: 'Paid subscriptions',
          value: formatCount(overview.kpis.paidSubscriptions),
          colorHint: 'blue' as const,
        },
        {
          label: 'Conversion rate',
          value: `${overview.kpis.conversionRate}%`,
          colorHint:
            Number(overview.kpis.conversionRate) > 0
              ? ('green' as const)
              : ('amber' as const),
        },
      ],
      notes: [
        'Sales events count checkout, renew, and admin_extend periods created in the window.',
        'Catalog revenue multiplies list price × event — not settlement cash from Paystack/Stripe.',
        'Use Billing ledger for entitlement detail; this pack is the marketing and growth view.',
      ],
      tables: [
        {
          title: 'Revenue by addon',
          columns: [
            { key: 'addon', header: 'Addon', width: 1.6 },
            { key: 'slug', header: 'Slug', width: 1.2 },
            { key: 'events', header: 'Events', width: 0.8, align: 'right' },
            {
              key: 'revenue',
              header: 'Catalog revenue',
              width: 1.3,
              align: 'right',
            },
          ],
          rows: topAddons.map((row) => ({
            addon: row.name,
            slug: row.slug,
            events: row.events,
            revenue: Number(row.revenue.toFixed(2)),
          })),
        },
        {
          title: 'Top workspaces by addon spend',
          columns: [
            { key: 'tenant', header: 'Workspace', width: 1.6 },
            { key: 'slug', header: 'Slug', width: 1.2 },
            { key: 'events', header: 'Events', width: 0.8, align: 'right' },
            {
              key: 'revenue',
              header: 'Catalog revenue',
              width: 1.3,
              align: 'right',
            },
          ],
          rows: topTenants.map((row) => ({
            tenant: row.name,
            slug: row.slug,
            events: row.events,
            revenue: Number(row.revenue.toFixed(2)),
          })),
        },
        this.capTable({
          title: 'Sales events',
          columns: [
            { key: 'when', header: 'When', width: 1.2 },
            { key: 'tenant', header: 'Workspace', width: 1.4 },
            { key: 'addon', header: 'Addon', width: 1.4 },
            { key: 'source', header: 'Source', width: 0.9 },
            { key: 'price', header: 'List price', width: 1, align: 'right' },
            { key: 'actor', header: 'Actor', width: 1.3 },
          ],
          rows: periods.slice(0, 200).map((row) => ({
            when: formatLagosDateTime(row.createdAt),
            tenant: row.tenant.name,
            addon: row.tenantAddon.addon.name,
            source: row.source,
            price: Number(
              decimalToNumber(row.tenantAddon.addon.price).toFixed(2),
            ),
            actor: row.renewedByEmail ?? row.renewedByName ?? '—',
          })),
          truncated: periods.length,
        }),
      ],
    };
  }

  private capTable(table: ReportTable & { truncated: number }): ReportTable {
    const { truncated, ...rest } = table;
    return {
      ...rest,
      truncated: truncated > rest.rows.length ? truncated : undefined,
    };
  }

  private async mrrByTenantIds(ids: string[]) {
    const map = new Map<string, number>();
    if (ids.length === 0) return map;
    const addons = await this.prisma.tenantAddon.findMany({
      where: { tenantId: { in: ids }, status: 'active' },
      select: {
        tenantId: true,
        addon: { select: { price: true, isCore: true } },
      },
    });
    for (const row of addons) {
      if (row.addon.isCore) continue;
      map.set(
        row.tenantId,
        (map.get(row.tenantId) ?? 0) + decimalToNumber(row.addon.price),
      );
    }
    return map;
  }
}
