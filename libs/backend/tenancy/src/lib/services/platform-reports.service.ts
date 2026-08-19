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
  formatCount,
  formatLagosDate,
  formatLagosDateTime,
  formatMoney,
  slugifyFilename,
  stampForFilename,
  windowLabel,
  windowMs,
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
    description: 'Every workspace on the platform — status, owner, seats, addons, and catalog MRR.',
    includes: ['Workspace status', 'Owner email', 'Seat and addon counts', 'Catalog MRR'],
    windowed: false,
  },
  {
    type: 'billing',
    title: 'Billing ledger',
    description: 'Commercial entitlements: addon, rail, period, and collection status.',
    includes: ['Paid and trial mix', 'Provider split', 'Period dates', 'At-risk subscriptions'],
    windowed: false,
  },
  {
    type: 'users',
    title: 'User directory',
    description: 'Tenant people across the platform — identity proof, workspace, and last login.',
    includes: ['Verified email', 'Primary workspace', 'Owner flag', 'Last login'],
    windowed: false,
  },
  {
    type: 'auth',
    title: 'Authentication activity',
    description: 'Sign-in attempts in the selected window — successes, failures, and noisy IPs.',
    includes: ['Success vs failure mix', 'Failure reasons', 'Masked source IPs'],
    windowed: true,
  },
  {
    type: 'ops',
    title: 'API operations',
    description: 'Recorded request volume, error rates, hottest routes, and recent failures.',
    includes: ['Request and error counts', 'Hottest endpoints', 'Recent 5xx/4xx rows'],
    windowed: true,
  },
  {
    type: 'admins',
    title: 'Control Centre operators',
    description: 'Platform admins who can sign into this console — roles, status, last login.',
    includes: ['Assigned roles', 'Account status', 'Session count'],
    windowed: false,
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

  private async buildDocument(
    input: GeneratePlatformReportInput,
    generatedBy: string,
    platform: { name: string; currency: string; timezone: string },
  ): Promise<ReportDocument> {
    const since = new Date(Date.now() - windowMs(input.window));
    const catalogItem = CATALOG.find((item) => item.type === input.type);

    const base = {
      platformName: platform.name,
      generatedAt: new Date(),
      generatedBy,
      timezone: platform.timezone,
      windowLabel: windowLabel(input.window),
      confidential: true as const,
      subtitle: catalogItem?.description ?? '',
    };

    switch (input.type) {
      case 'executive':
        return this.executive(base, platform, since);
      case 'tenants':
        return this.tenants(base, platform);
      case 'billing':
        return this.billingLedger(base, platform);
      case 'users':
        return this.userDirectory(base);
      case 'auth':
        return this.authActivity(base, since);
      case 'ops':
        return this.opsTraffic(base, since);
      case 'admins':
        return this.adminDirectory(base);
    }
  }

  private async executive(
    base: Omit<ReportDocument, 'title' | 'kpis' | 'tables' | 'notes'>,
    platform: { currency: string },
    since: Date,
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
          where: { deletedAt: null, createdAt: { gte: since } },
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
    const totalTenants = Object.values(statusCount).reduce((sum, n) => sum + n, 0);

    return {
      ...base,
      title: 'Executive snapshot',
      kpis: [
        { label: 'Workspaces', value: formatCount(totalTenants) },
        { label: 'Catalog MRR', value: formatMoney(billing.kpis.mrr, platform.currency) },
        { label: 'People', value: formatCount(people.kpis.totalUsers) },
        { label: 'Online now', value: formatCount(people.kpis.onlineNow) },
        { label: 'Platform health', value: health.overall },
        { label: 'API success (24h)', value: `${health.kpis.successRate24h}%` },
        {
          label: `New workspaces (${base.windowLabel.toLowerCase()})`,
          value: formatCount(newTenants),
        },
        { label: 'Failed logins (24h)', value: formatCount(people.kpis.failedLogins24h) },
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
    const total = await this.prisma.tenant.count({ where: { deletedAt: null } });
    const mrrByTenant = await this.mrrByTenantIds(tenants.map((row) => row.id));
    const statusMix: Record<'active' | 'trial' | 'suspended' | 'cancelled', number> = {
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
        { label: 'Catalog MRR', value: formatMoney(overview.kpis.mrr, platform.currency) },
        { label: 'Paid seats', value: formatCount(overview.kpis.paidSubscriptions) },
        { label: 'Live entitlements', value: formatCount(overview.kpis.liveEntitlements) },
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
            amount: row.isCore ? 'Core' : formatMoney(row.amount, platform.currency),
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
        { label: 'Failed logins (24h)', value: formatCount(overview.kpis.failedLogins24h) },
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
  ): Promise<ReportDocument> {
    const where: Prisma.AuthAttemptWhereInput = { createdAt: { gte: since } };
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
  ): Promise<ReportDocument> {
    const where: Prisma.ApiRequestLogWhereInput = { createdAt: { gte: since } };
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
          value: total ? `${Math.round(((total - errors) / total) * 100)}%` : '—',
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
            role: row.roles.map((item) => item.role.name).join(', ') || 'Unassigned',
            status: row.status,
            sessions: row._count.sessions,
            lastLogin: formatLagosDateTime(row.lastLoginAt),
          })),
        },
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
