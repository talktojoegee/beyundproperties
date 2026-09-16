import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@saas/database';
import { PrismaService } from '@saas/database';
import { ListPlatformLogsQuery } from '@saas/validation';
import { Socket } from 'node:net';
import { PlatformBillingService } from './platform-billing.service';
import { PlatformTenantsService } from './platform-tenants.service';
import { PlatformUsersService } from './platform-users.service';

const DAY_MS = 86_400_000;
const RETENTION_MS = 14 * DAY_MS;
const SAMPLE_CAP = 20_000;

type ProbeStatus = 'healthy' | 'degraded' | 'down' | 'planned';

export type OpsServiceKey =
  | 'api'
  | 'postgres'
  | 'redis'
  | 'web'
  | 'mail'
  | 'paystack'
  | 'stripe';

function percentile(values: number[], p: number) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.min(
    sorted.length - 1,
    Math.max(0, Math.ceil((p / 100) * sorted.length) - 1),
  );
  return sorted[rank];
}

function round(value: number, digits = 1) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function windowStart(window: ListPlatformLogsQuery['window']) {
  const now = Date.now();
  if (window === '15m') return new Date(now - 15 * 60 * 1000);
  if (window === '1h') return new Date(now - 60 * 60 * 1000);
  if (window === '7d') return new Date(now - 7 * DAY_MS);
  return new Date(now - DAY_MS);
}

function levelFromStatus(status: number): 'info' | 'warn' | 'error' {
  if (status >= 500) return 'error';
  if (status >= 400) return 'warn';
  return 'info';
}

function formatUptime(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 48) return `${Math.floor(hours / 24)}d ${hours % 24}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

function probeTcp(host: string, port: number, timeoutMs = 1200) {
  return new Promise<{ ok: boolean; ms: number; error?: string }>((resolve) => {
    const started = Date.now();
    const socket = new Socket();
    const done = (ok: boolean, error?: string) => {
      socket.destroy();
      resolve({ ok, ms: Date.now() - started, error });
    };
    socket.setTimeout(timeoutMs);
    socket.once('connect', () => done(true));
    socket.once('timeout', () => done(false, 'timeout'));
    socket.once('error', (error) => done(false, error.message));
    socket.connect(port, host);
  });
}

function parseRedisUrl(raw?: string) {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return {
      host: url.hostname || '127.0.0.1',
      port: Number(url.port || 6379),
    };
  } catch {
    return null;
  }
}

@Injectable()
export class PlatformOpsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly billing: PlatformBillingService,
    private readonly users: PlatformUsersService,
    private readonly tenants: PlatformTenantsService,
  ) {}

  async dashboard() {
    const [health, billing, users, counters, activity, recentErrors] =
      await Promise.all([
        this.health(),
        this.billing.overview(),
        this.users.overview(),
        this.tenants.getCounters(),
        this.recentActivity(),
        this.recentErrors(),
      ]);

    void this.pruneOldLogs();

    return {
      checkedAt: new Date().toISOString(),
      kpis: {
        activeTenants: counters.active,
        tenantTotal: counters.total,
        createdThisWeek: counters.createdThisWeek,
        billingOverdue: counters.billingOverdue,
        onlineNow: users.kpis.onlineNow,
        onlineTenants: users.kpis.onlineTenants,
        mrr: billing.kpis.mrr,
        paidSubscriptions: billing.kpis.paidSubscriptions,
        atRisk: billing.kpis.atRisk,
        p95Ms: health.kpis.p95Ms,
        successRate: health.kpis.successRate24h,
        requests24h: health.kpis.requests24h,
      },
      mix: billing.mix,
      providers: billing.providers,
      people: {
        totalUsers: users.kpis.totalUsers,
        verifiedUsers: users.kpis.verifiedUsers,
        failedLogins24h: users.kpis.failedLogins24h,
        flaggedIps: users.kpis.flaggedIps,
        recency: users.recency,
      },
      health: {
        overall: health.overall,
        services: health.services,
        issueCount: health.issues.length,
      },
      volume: health.hourly,
      activity,
      errors: recentErrors,
      insights: this.dashboardInsights({
        health,
        billing,
        users,
        counters,
      }),
    };
  }

  async health() {
    const [postgres, redis, web, metricsLite] = await Promise.all([
      this.probePostgres(),
      this.probeRedis(),
      this.probeWeb(),
      this.metricsLite(),
    ]);

    const mail = this.probeMail();
    const paystack = this.probePaystack();
    const stripe = this.probeStripe();
    const api = {
      key: 'api' as const,
      name: 'API (NestJS)',
      detail: this.config.get<string>('API_URL', 'http://localhost:3002'),
      role: 'Control plane and tenant REST',
      status: 'healthy' as ProbeStatus,
      metric: `Up ${formatUptime(process.uptime())}`,
      latencyMs: metricsLite.p95Ms,
    };

    const services = [api, postgres, redis, web, mail, paystack, stripe];
    const overall = this.overallStatus(services);
    const issues = this.deriveIssues(services, metricsLite);

    return {
      checkedAt: new Date().toISOString(),
      overall,
      processUptimeSec: Math.round(process.uptime()),
      kpis: {
        healthy: services.filter((row) => row.status === 'healthy').length,
        degraded: services.filter((row) => row.status === 'degraded').length,
        down: services.filter((row) => row.status === 'down').length,
        planned: services.filter((row) => row.status === 'planned').length,
        successRate24h: metricsLite.successRate,
        p95Ms: metricsLite.p95Ms,
        requests24h: metricsLite.requests24h,
        errors24h: metricsLite.errors5xx,
      },
      services,
      dependencies: [
        {
          from: 'Web',
          to: 'API',
          detail: 'Next.js tenant app → NestJS',
          status: web.status === 'down' ? 'degraded' : api.status,
        },
        {
          from: 'API',
          to: 'PostgreSQL',
          detail: 'Prisma connection pool',
          status: postgres.status,
        },
        {
          from: 'API',
          to: 'Redis',
          detail: 'Reserved for cache and jobs — not on the request path yet',
          status: redis.status,
        },
        {
          from: 'Billing',
          to: 'Paystack',
          detail: 'Checkout and webhooks',
          status: paystack.status,
        },
        {
          from: 'Billing',
          to: 'Stripe',
          detail: 'International card rail',
          status: stripe.status,
        },
        {
          from: 'API',
          to: 'Mail',
          detail: 'Verification, invites, invoices',
          status: mail.status,
        },
      ],
      history: metricsLite.daily,
      hourly: metricsLite.hourly,
      issues,
    };
  }

  async metrics() {
    const since = new Date(Date.now() - DAY_MS);
    const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);
    const [requests24h, status4xx, status5xx, lastFiveMin, sample] =
      await Promise.all([
        this.prisma.apiRequestLog.count({
          where: { createdAt: { gte: since } },
        }),
        this.prisma.apiRequestLog.count({
          where: {
            createdAt: { gte: since },
            statusCode: { gte: 400, lt: 500 },
          },
        }),
        this.prisma.apiRequestLog.count({
          where: { createdAt: { gte: since }, statusCode: { gte: 500 } },
        }),
        this.prisma.apiRequestLog.count({
          where: { createdAt: { gte: fiveMinAgo } },
        }),
        this.prisma.apiRequestLog.findMany({
          where: { createdAt: { gte: since } },
          orderBy: { createdAt: 'desc' },
          take: SAMPLE_CAP,
          select: {
            method: true,
            path: true,
            statusCode: true,
            durationMs: true,
            createdAt: true,
          },
        }),
      ]);

    const durations = sample.map((row) => row.durationMs);
    const success = Math.max(0, requests24h - status4xx - status5xx);
    const successRate =
      requests24h > 0 ? round((success / requests24h) * 100, 2) : 100;
    const p95Ms = percentile(durations, 95);
    const p50Ms = percentile(durations, 50);

    return {
      checkedAt: new Date().toISOString(),
      kpis: {
        requests24h,
        requestsPerMin: round(lastFiveMin / 5, 1),
        successRate,
        status4xx,
        status5xx,
        p50Ms,
        p95Ms,
        sampled: sample.length,
      },
      hourly: this.hourlySeries(sample),
      daily: this.dailySeries(sample, requests24h, successRate),
      endpoints: this.topEndpoints(sample),
    };
  }

  async listLogs(query: ListPlatformLogsQuery) {
    const since = windowStart(query.window);
    const search = query.search?.trim();
    const where: Prisma.ApiRequestLogWhereInput = {
      createdAt: { gte: since },
      ...(query.method ? { method: query.method } : {}),
      ...(query.level === 'error' ? { statusCode: { gte: 500 } } : {}),
      ...(query.level === 'warn' ? { statusCode: { gte: 400, lt: 500 } } : {}),
      ...(query.level === 'info' ? { statusCode: { lt: 400 } } : {}),
      ...(search
        ? {
            OR: [
              { path: { contains: search, mode: 'insensitive' } },
              { tenantSlug: { contains: search, mode: 'insensitive' } },
              { method: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const total = await this.prisma.apiRequestLog.count({ where });
    const totalPages = Math.max(1, Math.ceil(total / query.limit) || 1);
    const page = Math.min(query.page, totalPages);
    const rows = await this.prisma.apiRequestLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * query.limit,
      take: query.limit,
    });

    return {
      data: rows.map((row) => ({
        id: row.id,
        method: row.method,
        path: row.path,
        statusCode: row.statusCode,
        durationMs: row.durationMs,
        tenantSlug: row.tenantSlug,
        ipAddress: row.ipAddress,
        level: levelFromStatus(row.statusCode),
        createdAt: row.createdAt.toISOString(),
      })),
      meta: { page, limit: query.limit, total, totalPages },
    };
  }

  private async metricsLite() {
    const metrics = await this.metrics();
    return {
      successRate: metrics.kpis.successRate,
      p95Ms: metrics.kpis.p95Ms,
      requests24h: metrics.kpis.requests24h,
      errors5xx: metrics.kpis.status5xx,
      daily: metrics.daily,
      hourly: metrics.hourly,
    };
  }

  private async probePostgres() {
    const pool = this.prisma.poolStats();
    try {
      const ms = await this.prisma.pingDatabase();
      const saturated = pool.waiting > 0 || pool.total >= 18;
      return {
        key: 'postgres' as const,
        name: 'PostgreSQL',
        detail: 'Primary datastore · Prisma pool',
        role: 'Source of truth for tenants, billing, and identity',
        status: (saturated ? 'degraded' : 'healthy') as ProbeStatus,
        metric: `${pool.total} conn · ${ms}ms ping${pool.waiting ? ` · ${pool.waiting} waiting` : ''}`,
        latencyMs: ms,
      };
    } catch (error) {
      return {
        key: 'postgres' as const,
        name: 'PostgreSQL',
        detail: 'Primary datastore · Prisma pool',
        role: 'Source of truth for tenants, billing, and identity',
        status: 'down' as ProbeStatus,
        metric: error instanceof Error ? error.message : 'Unreachable',
        latencyMs: null as number | null,
      };
    }
  }

  private async probeRedis() {
    const raw = this.config.get<string>('REDIS_URL');
    const parsed = parseRedisUrl(raw);
    if (!parsed) {
      return {
        key: 'redis' as const,
        name: 'Redis',
        detail: 'REDIS_URL is not set',
        role: 'Not on the live request path — reserved for cache and jobs',
        status: 'planned' as ProbeStatus,
        metric: 'Not configured',
        latencyMs: null as number | null,
      };
    }
    const result = await probeTcp(parsed.host, parsed.port);
    return {
      key: 'redis' as const,
      name: 'Redis',
      detail: `${parsed.host}:${parsed.port}`,
      role: 'Not on the live request path — reserved for cache and jobs',
      status: (result.ok ? 'healthy' : 'degraded') as ProbeStatus,
      metric: result.ok ? `${result.ms}ms TCP` : result.error || 'Unreachable',
      latencyMs: result.ok ? result.ms : null,
    };
  }

  private async probeWeb() {
    const appUrl = this.config.get<string>('APP_URL', 'http://localhost:4300');
    const started = Date.now();
    try {
      const response = await fetch(appUrl, {
        method: 'GET',
        redirect: 'manual',
        signal: AbortSignal.timeout(1600),
      });
      const ms = Date.now() - started;
      const ok = response.status < 500;
      return {
        key: 'web' as const,
        name: 'Web (Next.js)',
        detail: appUrl,
        role: 'Tenant application',
        status: (ok ? 'healthy' : 'degraded') as ProbeStatus,
        metric: ok ? `${response.status} · ${ms}ms` : `HTTP ${response.status}`,
        latencyMs: ms,
      };
    } catch {
      return {
        key: 'web' as const,
        name: 'Web (Next.js)',
        detail: appUrl,
        role: 'Tenant application',
        status: 'degraded' as ProbeStatus,
        metric: 'Unreachable from API host',
        latencyMs: null as number | null,
      };
    }
  }

  private probeMail() {
    const explicit = this.config
      .get<string>('EMAIL_PROVIDER')
      ?.trim()
      .toLowerCase();
    const resendKey = this.config.get<string>('RESEND_API_KEY');
    const token = this.config.get<string>('MAILTRAP_API_TOKEN');
    const host = this.config.get<string>('SMTP_HOST', 'localhost');
    const provider =
      explicit === 'resend' ||
      explicit === 'mailtrap' ||
      explicit === 'log' ||
      explicit === 'ses'
        ? explicit === 'ses'
          ? 'resend'
          : explicit
        : resendKey
          ? 'resend'
          : token
            ? 'mailtrap'
            : 'log';

    if (provider === 'resend') {
      const from =
        this.config.get<string>('RESEND_FROM_EMAIL') ||
        this.config.get<string>('SMTP_FROM') ||
        'unset';
      return {
        key: 'mail' as const,
        name: 'Mail (Resend)',
        detail: `From ${from}`,
        role: 'Verification, invites, invoices',
        status: (resendKey ? 'healthy' : 'degraded') as ProbeStatus,
        metric: resendKey ? 'API key present' : 'Missing RESEND_API_KEY',
        latencyMs: null as number | null,
      };
    }

    if (provider === 'mailtrap' && token) {
      return {
        key: 'mail' as const,
        name: 'Mail (Mailtrap)',
        detail: 'Sending API token present',
        role: 'Verification, invites, invoices',
        status: 'healthy' as ProbeStatus,
        metric: 'Configured',
        latencyMs: null as number | null,
      };
    }

    return {
      key: 'mail' as const,
      name: 'Mail',
      detail: `Provider ${provider} · SMTP ${host}`,
      role: 'Verification, invites, invoices',
      status: 'planned' as ProbeStatus,
      metric: 'Dev fallback (stdout)',
      latencyMs: null as number | null,
    };
  }

  private probePaystack() {
    const enabled = Boolean(this.config.get<string>('PAYSTACK_SECRET_KEY'));
    const isPrimary =
      this.config.get<string>('BILLING_DEFAULT_PROVIDER') === 'paystack';
    return {
      key: 'paystack' as const,
      name: 'Paystack',
      detail: 'NGN cards and transfers',
      role: isPrimary ? 'Primary checkout rail' : 'Configured checkout rail',
      status: (enabled
        ? 'healthy'
        : isPrimary
          ? 'degraded'
          : 'planned') as ProbeStatus,
      metric: enabled ? 'Keys present' : 'Missing secret key',
      latencyMs: null as number | null,
    };
  }

  private probeStripe() {
    const enabled = Boolean(this.config.get<string>('STRIPE_SECRET_KEY'));
    const isPrimary =
      this.config.get<string>('BILLING_DEFAULT_PROVIDER') === 'stripe';
    return {
      key: 'stripe' as const,
      name: 'Stripe',
      detail: 'International cards',
      role: isPrimary ? 'Primary checkout rail' : 'Alternate checkout rail',
      status: (enabled
        ? 'healthy'
        : isPrimary
          ? 'degraded'
          : 'planned') as ProbeStatus,
      metric: enabled ? 'Keys present' : 'Missing secret key',
      latencyMs: null as number | null,
    };
  }

  private overallStatus(
    services: Array<{ key: OpsServiceKey; status: ProbeStatus }>,
  ): ProbeStatus {
    const critical = services.filter(
      (row) => row.key === 'api' || row.key === 'postgres',
    );
    if (critical.some((row) => row.status === 'down')) return 'down';
    if (
      services.some((row) => row.status === 'down' || row.status === 'degraded')
    ) {
      return 'degraded';
    }
    return 'healthy';
  }

  private deriveIssues(
    services: Array<{
      key: OpsServiceKey;
      name: string;
      status: ProbeStatus;
      metric: string;
      detail: string;
    }>,
    metrics: { errors5xx: number; successRate: number; requests24h: number },
  ) {
    const issues: Array<{
      id: string;
      severity: 'high' | 'medium' | 'low';
      title: string;
      detail: string;
      service: string;
    }> = [];

    for (const service of services) {
      if (service.status === 'down') {
        issues.push({
          id: `${service.key}-down`,
          severity: 'high',
          title: `${service.name} is unreachable`,
          detail: service.metric,
          service: service.key,
        });
      } else if (service.status === 'degraded') {
        issues.push({
          id: `${service.key}-degraded`,
          severity: service.key === 'postgres' ? 'high' : 'medium',
          title: `${service.name} needs attention`,
          detail: `${service.detail}. ${service.metric}`,
          service: service.key,
        });
      }
    }

    if (metrics.errors5xx > 0) {
      issues.push({
        id: 'http-5xx',
        severity: metrics.errors5xx > 10 ? 'high' : 'medium',
        title: `${metrics.errors5xx} server error${metrics.errors5xx === 1 ? '' : 's'} in 24h`,
        detail: `Success rate is ${metrics.successRate}% across ${metrics.requests24h} recorded requests.`,
        service: 'api',
      });
    }

    return issues;
  }

  private hourlySeries(
    sample: Array<{ createdAt: Date; statusCode: number; durationMs: number }>,
  ) {
    const buckets = new Map<
      string,
      { requests: number; errors: number; duration: number }
    >();
    const now = new Date();
    now.setMinutes(0, 0, 0);
    for (let i = 23; i >= 0; i -= 1) {
      const hour = new Date(now.getTime() - i * 60 * 60 * 1000);
      buckets.set(hour.toISOString(), { requests: 0, errors: 0, duration: 0 });
    }
    for (const row of sample) {
      const hour = new Date(row.createdAt);
      hour.setMinutes(0, 0, 0);
      const key = hour.toISOString();
      const bucket = buckets.get(key);
      if (!bucket) continue;
      bucket.requests += 1;
      bucket.duration += row.durationMs;
      if (row.statusCode >= 400) bucket.errors += 1;
    }
    return [...buckets.entries()].map(([hour, bucket]) => ({
      hour,
      label: new Date(hour).toLocaleTimeString('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }),
      requests: bucket.requests,
      errors: bucket.errors,
      avgMs: bucket.requests
        ? Math.round(bucket.duration / bucket.requests)
        : 0,
    }));
  }

  private dailySeries(
    sample: Array<{ createdAt: Date; statusCode: number }>,
    requests24h: number,
    successRate: number,
  ) {
    const buckets = new Map<string, { requests: number; ok: number }>();
    for (let i = 6; i >= 0; i -= 1) {
      const day = new Date();
      day.setHours(0, 0, 0, 0);
      day.setDate(day.getDate() - i);
      buckets.set(day.toISOString(), { requests: 0, ok: 0 });
    }
    for (const row of sample) {
      const day = new Date(row.createdAt);
      day.setHours(0, 0, 0, 0);
      const bucket = buckets.get(day.toISOString());
      if (!bucket) continue;
      bucket.requests += 1;
      if (row.statusCode < 400) bucket.ok += 1;
    }
    const series = [...buckets.entries()].map(([date, bucket]) => ({
      date,
      requests: bucket.requests,
      successRate:
        bucket.requests > 0
          ? round((bucket.ok / bucket.requests) * 100, 2)
          : null,
    }));
    if (series.every((row) => row.requests === 0) && requests24h > 0) {
      series[series.length - 1] = {
        ...series[series.length - 1],
        requests: requests24h,
        successRate,
      };
    }
    return series;
  }

  private topEndpoints(
    sample: Array<{
      method: string;
      path: string;
      statusCode: number;
      durationMs: number;
    }>,
  ) {
    const grouped = new Map<
      string,
      {
        method: string;
        path: string;
        count: number;
        errors: number;
        durations: number[];
      }
    >();
    for (const row of sample) {
      const key = `${row.method} ${row.path}`;
      const current = grouped.get(key) ?? {
        method: row.method,
        path: row.path,
        count: 0,
        errors: 0,
        durations: [],
      };
      current.count += 1;
      current.durations.push(row.durationMs);
      if (row.statusCode >= 400) current.errors += 1;
      grouped.set(key, current);
    }
    return [...grouped.values()]
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)
      .map((row) => ({
        method: row.method,
        path: row.path,
        count: row.count,
        errors: row.errors,
        avgMs: Math.round(
          row.durations.reduce((sum, value) => sum + value, 0) /
            Math.max(1, row.durations.length),
        ),
        p95Ms: percentile(row.durations, 95),
      }));
  }

  private async recentActivity() {
    const [tenants, addons, users] = await Promise.all([
      this.prisma.tenant.findMany({
        where: { deletedAt: null },
        orderBy: { createdAt: 'desc' },
        take: 6,
        select: {
          id: true,
          name: true,
          slug: true,
          createdAt: true,
          status: true,
        },
      }),
      this.prisma.tenantAddon.findMany({
        orderBy: { installedAt: 'desc' },
        take: 6,
        select: {
          id: true,
          installedAt: true,
          status: true,
          addon: { select: { name: true } },
          tenant: { select: { id: true, name: true } },
        },
      }),
      this.prisma.user.findMany({
        where: { deletedAt: null },
        orderBy: { createdAt: 'desc' },
        take: 4,
        select: { id: true, email: true, createdAt: true },
      }),
    ]);

    const events = [
      ...tenants.map((row) => ({
        id: `tenant-${row.id}`,
        at: row.createdAt.toISOString(),
        tenantId: row.id,
        tenantName: row.name,
        title: `Workspace ${row.status === 'trial' ? 'started a trial' : 'was provisioned'}`,
        kind: 'tenant' as const,
      })),
      ...addons.map((row) => ({
        id: `addon-${row.id}`,
        at: row.installedAt.toISOString(),
        tenantId: row.tenant.id,
        tenantName: row.tenant.name,
        title: `${row.addon.name} ${row.status === 'trial' ? 'trial started' : 'installed'}`,
        kind: 'addon' as const,
      })),
      ...users.map((row) => ({
        id: `user-${row.id}`,
        at: row.createdAt.toISOString(),
        tenantId: null as string | null,
        tenantName: row.email,
        title: 'New account created',
        kind: 'user' as const,
      })),
    ];

    return events
      .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
      .slice(0, 8);
  }

  private async recentErrors() {
    const [httpErrors, failedLogins] = await Promise.all([
      this.prisma.apiRequestLog.findMany({
        where: { statusCode: { gte: 400 } },
        orderBy: { createdAt: 'desc' },
        take: 8,
        select: {
          id: true,
          method: true,
          path: true,
          statusCode: true,
          durationMs: true,
          createdAt: true,
        },
      }),
      this.prisma.authAttempt.findMany({
        where: { success: false },
        orderBy: { createdAt: 'desc' },
        take: 4,
        select: { id: true, email: true, reason: true, createdAt: true },
      }),
    ]);

    return [
      ...httpErrors.map((row) => ({
        id: row.id,
        at: row.createdAt.toISOString(),
        title: `${row.method} ${row.path}`,
        detail: `${row.statusCode} · ${row.durationMs}ms`,
        level: levelFromStatus(row.statusCode),
      })),
      ...failedLogins.map((row) => ({
        id: `auth-${row.id}`,
        at: row.createdAt.toISOString(),
        title: `login failed · ${row.email}`,
        detail: row.reason?.replace(/_/g, ' ') || 'invalid credentials',
        level: 'warn' as const,
      })),
    ]
      .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
      .slice(0, 8);
  }

  private dashboardInsights(input: {
    health: Awaited<ReturnType<PlatformOpsService['health']>>;
    billing: Awaited<ReturnType<PlatformBillingService['overview']>>;
    users: Awaited<ReturnType<PlatformUsersService['overview']>>;
    counters: Awaited<ReturnType<PlatformTenantsService['getCounters']>>;
  }) {
    const topIssue = input.health.issues[0];
    const mrr = input.billing.kpis.mrr;
    const atRisk = input.billing.kpis.atRisk;
    const failed = input.users.kpis.failedLogins24h;
    const overdue = input.counters.billingOverdue;

    return [
      {
        title: topIssue
          ? topIssue.title
          : 'No infrastructure incident on this desk',
        body: topIssue
          ? topIssue.detail
          : 'API and Postgres answered. Remaining yellows are configuration, not outages.',
      },
      {
        title:
          atRisk || overdue
            ? `${atRisk + overdue} commercial risk${atRisk + overdue === 1 ? '' : 's'} on the book`
            : `${input.billing.kpis.paidSubscriptions} paid seat${input.billing.kpis.paidSubscriptions === 1 ? '' : 's'} on the platform`,
        body:
          atRisk || overdue
            ? `${overdue} workspace${overdue === 1 ? '' : 's'} overdue, ${atRisk} entitlement${atRisk === 1 ? '' : 's'} past_due or incomplete. That is collection work, not a chart.`
            : `Platform MRR is ${mrr}. Conversion sits at ${input.billing.kpis.conversionRate}% of live seats.`,
      },
      {
        title: failed
          ? `${failed} failed login${failed === 1 ? '' : 's'} in 24h`
          : `${input.health.kpis.successRate24h}% of recorded API calls succeeded`,
        body: failed
          ? `${input.users.kpis.flaggedIps} IP${input.users.kpis.flaggedIps === 1 ? '' : 's'} retried at least three times. Check Users & Sessions before you page anyone.`
          : input.health.kpis.requests24h
            ? `p95 is ${input.health.kpis.p95Ms}ms across ${input.health.kpis.requests24h} requests. This is observed traffic, not a synthetic SLA.`
            : 'No API traffic recorded yet in the last 24 hours. Numbers will populate as tenants use the product.',
      },
    ];
  }

  private pruneOldLogs() {
    void this.prisma.apiRequestLog
      .deleteMany({
        where: { createdAt: { lt: new Date(Date.now() - RETENTION_MS) } },
      })
      .catch(() => undefined);
  }
}
