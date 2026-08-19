import { Injectable } from '@nestjs/common';
import { Prisma } from '@saas/database';
import { PrismaService } from '@saas/database';
import {
  ListPlatformAuthEventsQuery,
  ListPlatformSessionsQuery,
  ListPlatformUsersQuery,
} from '@saas/validation';

const ONLINE_MS = 15 * 60 * 1000;
const DAY_MS = 86_400_000;

type AuthEventType = 'login' | 'failed' | 'logout' | 'register';

function displayName(
  firstName: string | null | undefined,
  lastName: string | null | undefined,
  email: string,
) {
  const name = [firstName, lastName].filter(Boolean).join(' ').trim();
  return name || email;
}

function parseDevice(
  userAgent: string | null | undefined,
  deviceName?: string | null,
  deviceType?: string | null,
) {
  if (deviceName && deviceType) {
    return `${deviceName} / ${deviceType}`;
  }
  if (deviceName) return deviceName;
  if (!userAgent) return '—';
  const browser = userAgent.includes('Edg/')
    ? 'Edge'
    : userAgent.includes('Chrome/')
      ? 'Chrome'
      : userAgent.includes('Firefox/')
        ? 'Firefox'
        : userAgent.includes('Safari/')
          ? 'Safari'
          : 'Browser';
  const os = /iPhone|iPad|iOS/.test(userAgent)
    ? 'iOS'
    : userAgent.includes('Android')
      ? 'Android'
      : /Mac OS X|Macintosh/.test(userAgent)
        ? 'macOS'
        : userAgent.includes('Windows')
          ? 'Windows'
          : userAgent.includes('Linux')
            ? 'Linux'
            : 'Unknown';
  return `${browser} / ${os}`;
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

function windowStart(window: ListPlatformSessionsQuery['window']) {
  const now = Date.now();
  if (window === '15m') return new Date(now - ONLINE_MS);
  if (window === '1h') return new Date(now - 60 * 60 * 1000);
  if (window === '24h') return new Date(now - DAY_MS);
  return null;
}

@Injectable()
export class PlatformUsersService {
  constructor(private readonly prisma: PrismaService) {}

  async overview() {
    const now = new Date();
    const onlineSince = new Date(now.getTime() - ONLINE_MS);
    const weekAgo = new Date(now.getTime() - 7 * DAY_MS);
    const dayAgo = new Date(now.getTime() - DAY_MS);

    const [
      totalUsers,
      createdThisWeek,
      verifiedUsers,
      workspaceCount,
      onlineSessions,
      failedAttempts,
      failedByIp,
      tenantUserCounts,
    ] = await Promise.all([
      this.prisma.user.count({ where: { deletedAt: null } }),
      this.prisma.user.count({
        where: { deletedAt: null, createdAt: { gte: weekAgo } },
      }),
      this.prisma.user.count({
        where: { deletedAt: null, emailVerified: true },
      }),
      this.prisma.tenant.count({ where: { deletedAt: null } }),
      this.prisma.userSession.findMany({
        where: { lastActiveAt: { gte: onlineSince } },
        select: { userId: true, tenantId: true },
      }),
      this.prisma.authAttempt.count({
        where: { success: false, createdAt: { gte: dayAgo } },
      }),
      this.prisma.authAttempt.groupBy({
        by: ['ipAddress'],
        where: {
          success: false,
          createdAt: { gte: dayAgo },
        },
        _count: { _all: true },
      }),
      this.prisma.tenantMembership.groupBy({
        by: ['tenantId'],
        where: { deletedAt: null },
        _count: { _all: true },
      }),
    ]);

    const tenantLeaders = [...tenantUserCounts]
      .sort((a, b) => b._count._all - a._count._all)
      .slice(0, 8);

    const onlineUserIds = new Set(onlineSessions.map((row) => row.userId));
    const onlineTenantIds = new Set(
      onlineSessions.map((row) => row.tenantId).filter(Boolean),
    );
    const flaggedIps = failedByIp.filter(
      (row) => row.ipAddress && row._count._all >= 3,
    ).length;
    const avgSessions =
      onlineUserIds.size > 0
        ? Math.round((onlineSessions.length / onlineUserIds.size) * 10) / 10
        : 0;

    const tenantIds = tenantLeaders.map((row) => row.tenantId);
    const tenants = tenantIds.length
      ? await this.prisma.tenant.findMany({
          where: { id: { in: tenantIds } },
          select: { id: true, name: true, slug: true },
        })
      : [];
    const tenantName = new Map(tenants.map((row) => [row.id, row.name]));

    const recencyBuckets = await this.recencyBuckets();

    return {
      kpis: {
        totalUsers,
        createdThisWeek,
        onlineNow: onlineUserIds.size,
        onlineTenants: onlineTenantIds.size,
        workspaceCount,
        activeSessions: onlineSessions.length,
        avgSessionsPerUser: avgSessions,
        failedLogins24h: failedAttempts,
        flaggedIps,
        verifiedUsers,
      },
      mix: {
        verified: verifiedUsers,
        unverified: Math.max(0, totalUsers - verifiedUsers),
      },
      tenantLeaders: tenantLeaders.map((row) => ({
        name: tenantName.get(row.tenantId) ?? 'Unknown workspace',
        users: row._count._all,
        hint: `${row._count._all} people on this workspace`,
      })),
      recency: recencyBuckets,
    };
  }

  async listUsers(query: ListPlatformUsersQuery) {
    const search = query.search?.trim();
    const where: Prisma.UserWhereInput = {
      deletedAt: null,
      ...(query.verified === 'verified' ? { emailVerified: true } : {}),
      ...(query.verified === 'unverified' ? { emailVerified: false } : {}),
      ...(search
        ? {
            OR: [
              { email: { contains: search, mode: 'insensitive' } },
              { firstName: { contains: search, mode: 'insensitive' } },
              { lastName: { contains: search, mode: 'insensitive' } },
              {
                memberships: {
                  some: {
                    deletedAt: null,
                    tenant: {
                      OR: [
                        { name: { contains: search, mode: 'insensitive' } },
                        { slug: { contains: search, mode: 'insensitive' } },
                      ],
                    },
                  },
                },
              },
            ],
          }
        : {}),
    };

    const orderBy: Prisma.UserOrderByWithRelationInput =
      query.sort === 'name'
        ? { firstName: 'asc' }
        : query.sort === 'created'
          ? { createdAt: 'desc' }
          : query.sort === 'sessions'
            ? { sessions: { _count: 'desc' } }
            : { lastLoginAt: 'desc' };

    const total = await this.prisma.user.count({ where });
    const totalPages = Math.max(1, Math.ceil(total / query.limit) || 1);
    const page = Math.min(query.page, totalPages);

    const rows = await this.prisma.user.findMany({
      where,
      orderBy,
      skip: (page - 1) * query.limit,
      take: query.limit,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        emailVerified: true,
        lastLoginAt: true,
        createdAt: true,
        _count: {
          select: {
            sessions: true,
            memberships: { where: { deletedAt: null } },
          },
        },
        memberships: {
          where: { deletedAt: null },
          orderBy: [{ isOwner: 'desc' }, { joinedAt: 'asc' }],
          take: 3,
          select: {
            isOwner: true,
            status: true,
            tenant: { select: { id: true, name: true, slug: true } },
          },
        },
      },
    });

    return {
      data: rows.map((row) => {
        const primary = row.memberships[0]?.tenant ?? null;
        return {
          id: row.id,
          name: displayName(row.firstName, row.lastName, row.email),
          email: row.email,
          emailVerified: row.emailVerified,
          isOwner: Boolean(row.memberships[0]?.isOwner),
          sessionCount: row._count.sessions,
          lastLoginAt: row.lastLoginAt?.toISOString() ?? null,
          createdAt: row.createdAt.toISOString(),
          tenantId: primary?.id ?? null,
          tenantName: primary?.name ?? null,
          tenantSlug: primary?.slug ?? null,
          workspaceCount: row._count.memberships,
        };
      }),
      meta: { page, limit: query.limit, total, totalPages },
    };
  }

  async listSessions(query: ListPlatformSessionsQuery) {
    const search = query.search?.trim();
    const since = windowStart(query.window);
    const tenantIds = search
      ? (
          await this.prisma.tenant.findMany({
            where: {
              deletedAt: null,
              OR: [
                { slug: { contains: search, mode: 'insensitive' } },
                { name: { contains: search, mode: 'insensitive' } },
              ],
            },
            select: { id: true },
            take: 50,
          })
        ).map((row) => row.id)
      : [];
    const where: Prisma.UserSessionWhereInput = {
      ...(since ? { lastActiveAt: { gte: since } } : {}),
      ...(search
        ? {
            OR: [
              { user: { email: { contains: search, mode: 'insensitive' } } },
              {
                user: { firstName: { contains: search, mode: 'insensitive' } },
              },
              { user: { lastName: { contains: search, mode: 'insensitive' } } },
              { ipAddress: { contains: search, mode: 'insensitive' } },
              ...(tenantIds.length ? [{ tenantId: { in: tenantIds } }] : []),
            ],
          }
        : {}),
    };

    const total = await this.prisma.userSession.count({ where });
    const totalPages = Math.max(1, Math.ceil(total / query.limit) || 1);
    const page = Math.min(query.page, totalPages);

    const rows = await this.prisma.userSession.findMany({
      where,
      orderBy: { lastActiveAt: 'desc' },
      skip: (page - 1) * query.limit,
      take: query.limit,
      select: {
        id: true,
        tenantId: true,
        ipAddress: true,
        userAgent: true,
        deviceName: true,
        deviceType: true,
        lastActiveAt: true,
        createdAt: true,
        user: { select: { id: true, email: true, firstName: true, lastName: true } },
      },
    });

    const sessionTenantIds = [
      ...new Set(rows.map((row) => row.tenantId).filter(Boolean)),
    ] as string[];
    const tenants = sessionTenantIds.length
      ? await this.prisma.tenant.findMany({
          where: { id: { in: sessionTenantIds } },
          select: { id: true, slug: true, name: true },
        })
      : [];
    const tenantById = new Map(tenants.map((row) => [row.id, row]));

    return {
      data: rows.map((row) => {
        const tenant = row.tenantId ? tenantById.get(row.tenantId) : null;
        return {
          id: row.id,
          userId: row.user.id,
          userName: displayName(
            row.user.firstName,
            row.user.lastName,
            row.user.email,
          ),
          email: row.user.email,
          tenantId: tenant?.id ?? null,
          tenantName: tenant?.name ?? null,
          tenantSlug: tenant?.slug ?? null,
          device: parseDevice(row.userAgent, row.deviceName, row.deviceType),
          ipAddress: maskIp(row.ipAddress),
          lastActiveAt: row.lastActiveAt.toISOString(),
          createdAt: row.createdAt.toISOString(),
        };
      }),
      meta: { page, limit: query.limit, total, totalPages },
    };
  }

  async listEvents(query: ListPlatformAuthEventsQuery) {
    if (query.type === 'login' || query.type === 'failed') {
      return this.listAttemptEvents(query, query.type === 'login');
    }
    if (query.type === 'logout') {
      return this.listLogoutEvents(query);
    }
    if (query.type === 'register') {
      return this.listRegisterEvents(query);
    }
    return this.listMergedEvents(query);
  }

  private paginateMeta(total: number, page: number, limit: number) {
    const totalPages = Math.max(1, Math.ceil(total / limit) || 1);
    const safePage = Math.min(page, totalPages);
    return {
      page: safePage,
      limit,
      total,
      totalPages,
      skip: (safePage - 1) * limit,
    };
  }

  private attemptDetail(success: boolean, reason: string | null) {
    if (success) return 'Signed in';
    if (reason === 'invalid_credentials') return 'Failed — invalid credentials';
    if (reason === 'no_membership') return 'Failed — no workspace membership';
    return 'Failed — unknown account';
  }

  private async listAttemptEvents(
    query: ListPlatformAuthEventsQuery,
    success: boolean,
  ) {
    const search = query.search?.trim();
    const where: Prisma.AuthAttemptWhereInput = {
      success,
      ...(search
        ? { email: { contains: search, mode: 'insensitive' } }
        : {}),
    };
    const total = await this.prisma.authAttempt.count({ where });
    const meta = this.paginateMeta(total, query.page, query.limit);
    const rows = await this.prisma.authAttempt.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: meta.skip,
      take: query.limit,
      select: {
        id: true,
        email: true,
        success: true,
        reason: true,
        ipAddress: true,
        createdAt: true,
      },
    });
    return {
      data: rows.map((row) => ({
        id: `attempt-${row.id}`,
        type: (row.success ? 'login' : 'failed') as AuthEventType,
        email: row.email,
        detail: this.attemptDetail(row.success, row.reason),
        ipAddress: maskIp(row.ipAddress),
        createdAt: row.createdAt.toISOString(),
      })),
      meta: {
        page: meta.page,
        limit: meta.limit,
        total: meta.total,
        totalPages: meta.totalPages,
      },
    };
  }

  private async listLogoutEvents(query: ListPlatformAuthEventsQuery) {
    const search = query.search?.trim();
    const where: Prisma.RefreshTokenWhereInput = {
      revokedAt: { not: null },
      ...(search
        ? { user: { email: { contains: search, mode: 'insensitive' } } }
        : {}),
    };
    const total = await this.prisma.refreshToken.count({ where });
    const meta = this.paginateMeta(total, query.page, query.limit);
    const rows = await this.prisma.refreshToken.findMany({
      where,
      orderBy: { revokedAt: 'desc' },
      skip: meta.skip,
      take: query.limit,
      select: {
        id: true,
        revokedAt: true,
        ipAddress: true,
        user: { select: { email: true } },
      },
    });
    return {
      data: rows.map((row) => ({
        id: `logout-${row.id}`,
        type: 'logout' as const,
        email: row.user.email,
        detail: 'Session revoked',
        ipAddress: maskIp(row.ipAddress),
        createdAt: (row.revokedAt ?? new Date()).toISOString(),
      })),
      meta: {
        page: meta.page,
        limit: meta.limit,
        total: meta.total,
        totalPages: meta.totalPages,
      },
    };
  }

  private async listRegisterEvents(query: ListPlatformAuthEventsQuery) {
    const search = query.search?.trim();
    const where: Prisma.UserWhereInput = {
      deletedAt: null,
      ...(search
        ? { email: { contains: search, mode: 'insensitive' } }
        : {}),
    };
    const total = await this.prisma.user.count({ where });
    const meta = this.paginateMeta(total, query.page, query.limit);
    const rows = await this.prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: meta.skip,
      take: query.limit,
      select: { id: true, email: true, createdAt: true },
    });
    return {
      data: rows.map((row) => ({
        id: `register-${row.id}`,
        type: 'register' as const,
        email: row.email,
        detail: 'Account created',
        ipAddress: '—',
        createdAt: row.createdAt.toISOString(),
      })),
      meta: {
        page: meta.page,
        limit: meta.limit,
        total: meta.total,
        totalPages: meta.totalPages,
      },
    };
  }

  private async listMergedEvents(query: ListPlatformAuthEventsQuery) {
    const search = query.search?.trim().toLowerCase();
    const take = 200;
    const [attempts, revoked, registrations] = await Promise.all([
      this.prisma.authAttempt.findMany({
        orderBy: { createdAt: 'desc' },
        take,
        select: {
          id: true,
          email: true,
          success: true,
          reason: true,
          ipAddress: true,
          createdAt: true,
        },
      }),
      this.prisma.refreshToken.findMany({
        where: { revokedAt: { not: null } },
        orderBy: { revokedAt: 'desc' },
        take,
        select: {
          id: true,
          revokedAt: true,
          ipAddress: true,
          user: { select: { email: true } },
        },
      }),
      this.prisma.user.findMany({
        where: { deletedAt: null },
        orderBy: { createdAt: 'desc' },
        take: 80,
        select: { id: true, email: true, createdAt: true },
      }),
    ]);

    const events: Array<{
      id: string;
      type: AuthEventType;
      email: string;
      detail: string;
      ipAddress: string;
      createdAt: string;
    }> = [
      ...attempts.map((row) => ({
        id: `attempt-${row.id}`,
        type: (row.success ? 'login' : 'failed') as AuthEventType,
        email: row.email,
        detail: this.attemptDetail(row.success, row.reason),
        ipAddress: maskIp(row.ipAddress),
        createdAt: row.createdAt.toISOString(),
      })),
      ...revoked.map((row) => ({
        id: `logout-${row.id}`,
        type: 'logout' as AuthEventType,
        email: row.user.email,
        detail: 'Session revoked',
        ipAddress: maskIp(row.ipAddress),
        createdAt: (row.revokedAt ?? new Date()).toISOString(),
      })),
      ...registrations.map((row) => ({
        id: `register-${row.id}`,
        type: 'register' as AuthEventType,
        email: row.email,
        detail: 'Account created',
        ipAddress: '—',
        createdAt: row.createdAt.toISOString(),
      })),
    ];

    const filtered = events.filter((event) => {
      if (!search) return true;
      return `${event.email} ${event.detail} ${event.type}`
        .toLowerCase()
        .includes(search);
    });

    filtered.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

    const meta = this.paginateMeta(filtered.length, query.page, query.limit);
    return {
      data: filtered.slice(meta.skip, meta.skip + query.limit),
      meta: {
        page: meta.page,
        limit: meta.limit,
        total: meta.total,
        totalPages: meta.totalPages,
      },
    };
  }

  private async recencyBuckets() {
    const now = Date.now();
    const rows = await this.prisma.user.findMany({
      where: { deletedAt: null },
      select: { lastLoginAt: true },
    });
    const buckets = { now: 0, hour: 0, day: 0, week: 0, idle: 0 };
    for (const row of rows) {
      if (!row.lastLoginAt) {
        buckets.idle += 1;
        continue;
      }
      const delta = now - row.lastLoginAt.getTime();
      if (delta <= ONLINE_MS) buckets.now += 1;
      else if (delta <= 60 * 60 * 1000) buckets.hour += 1;
      else if (delta <= DAY_MS) buckets.day += 1;
      else if (delta <= 7 * DAY_MS) buckets.week += 1;
      else buckets.idle += 1;
    }
    return buckets;
  }
}
