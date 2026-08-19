import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, PrismaService } from '@saas/database';
import {
  AddonLifecycleService,
  AddonPeriodHistoryService,
} from '@saas/marketplace';
import {
  ListPlatformTenantsQuery,
  UpdatePlatformTenantAddonInput,
  UpdatePlatformTenantInput,
} from '@saas/validation';
import { TransactionalEmailService } from '@saas/notifications';

const ENTITLED_ADDON_STATUSES: Array<'active' | 'trial' | 'grace'> = [
  'active',
  'trial',
  'grace',
];
const PAID_ADDON_STATUSES: Array<'active'> = ['active'];
const ACTIVE_MEMBERSHIP_STATUSES: Array<'active'> = ['active'];
const BILLING_OVERDUE_STATUSES: Array<'past_due' | 'unpaid'> = [
  'past_due',
  'unpaid',
];

type TenantListRow = Prisma.TenantGetPayload<{
  include: {
    memberships: {
      where: { isOwner: true; deletedAt: null };
      take: 1;
      select: { user: { select: { email: true } } };
    };
    _count: {
      select: {
        memberships: true;
        addons: true;
      };
    };
  };
}>;

type TenantSort =
  | 'createdAt:desc'
  | 'createdAt:asc'
  | 'name:asc'
  | 'name:desc'
  | 'addonCount:desc'
  | 'addonCount:asc'
  | 'userCount:desc'
  | 'userCount:asc'
  | 'mrr:desc'
  | 'mrr:asc';

export interface PlatformTenantCounters {
  total: number;
  active: number;
  trial: number;
  suspended: number;
  cancelled: number;
  createdThisWeek: number;
  avgTrialDaysLeft: number | null;
  billingOverdue: number;
}

export interface PlatformTenantListItem {
  id: string;
  name: string;
  slug: string;
  status: string;
  planMrr: number;
  addonCount: number;
  userCount: number;
  createdAt: string;
  trialEndsAt: string | null;
  ownerEmail: string | null;
}

export interface PlatformTenantUser {
  id: string;
  membershipId: string;
  name: string;
  email: string;
  status: string;
  isOwner: boolean;
  roles: string[];
  lastLoginAt: string | null;
  lastActiveAt: string | null;
  joinedAt: string;
  emailVerified: boolean;
  sessionCount: number;
}

export interface PlatformTenantAddonPeriod {
  id: string;
  source: string;
  startsAt: string;
  endsAt: string | null;
  renewedBy: string;
  renewedByEmail: string | null;
  note: string | null;
  createdAt: string;
}

export interface PlatformTenantAddon {
  id: string;
  slug: string;
  name: string;
  status: string;
  price: number;
  isCore: boolean;
  trialEndsAt: string | null;
  graceEndsAt: string | null;
  activatedAt: string | null;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  periodStartsAt: string | null;
  periodEndsAt: string | null;
  subscriptionStatus: string | null;
  installedAt: string;
  metrics: Array<{ label: string; value: number }>;
  history: PlatformTenantAddonPeriod[];
}

export interface PlatformTenantActivity {
  id: string;
  at: string;
  addon: string;
  addonSlug: string;
  type: string;
  title: string;
  actor: string | null;
}

export interface PlatformTenantSession {
  id: string;
  userId: string;
  userName: string;
  email: string;
  device: string | null;
  ipAddress: string | null;
  lastActiveAt: string;
}

export interface PlatformTenantHealth {
  trialExpired: boolean;
  billingOverdue: boolean;
  lastSeenAt: string | null;
  activeSessions: number;
}

export interface PlatformTenantDetail extends PlatformTenantListItem {
  users: PlatformTenantUser[];
  addons: PlatformTenantAddon[];
  activity: PlatformTenantActivity[];
  sessions: PlatformTenantSession[];
  health: PlatformTenantHealth;
}

function paginate<T>(
  data: T[],
  total: number,
  page: number,
  limit: number,
) {
  return {
    data,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit) || 1),
    },
  };
}

function decimalToNumber(value: { toString(): string } | number | null): number {
  if (value == null) {
    return 0;
  }
  const parsed = Number(typeof value === 'number' ? value : value.toString());
  return Number.isFinite(parsed) ? parsed : 0;
}

function displayName(
  firstName: string | null,
  lastName: string | null,
  email: string,
): string {
  const name = [firstName, lastName].filter(Boolean).join(' ').trim();
  return name || email;
}

function commercialAddonStatus(row: {
  status: string;
  trialEndsAt: Date | null;
  subscription?: { currentPeriodEnd: Date | null } | null;
}): 'active' | 'trial' | 'expired' | 'cancelled' {
  if (row.status === 'cancelled') {
    return 'cancelled';
  }

  const now = Date.now();
  if (row.status === 'trial') {
    if (row.trialEndsAt && row.trialEndsAt.getTime() < now) {
      return 'expired';
    }
    return 'trial';
  }

  if (row.status === 'active') {
    const periodEnd = row.subscription?.currentPeriodEnd ?? null;
    if (periodEnd && periodEnd.getTime() < now) {
      return 'expired';
    }
    return 'active';
  }

  return 'expired';
}

function addUtcDays(from: Date, days: number) {
  const next = new Date(from.getTime());
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function mapAddonPeriod(row: {
  id: string;
  source: string;
  startsAt: Date;
  endsAt: Date | null;
  renewedByName: string | null;
  renewedByEmail: string | null;
  note: string | null;
  createdAt: Date;
}): PlatformTenantAddonPeriod {
  return {
    id: row.id,
    source: row.source,
    startsAt: row.startsAt.toISOString(),
    endsAt: row.endsAt?.toISOString() ?? null,
    renewedBy: row.renewedByName || row.renewedByEmail || 'System',
    renewedByEmail: row.renewedByEmail,
    note: row.note,
    createdAt: row.createdAt.toISOString(),
  };
}

@Injectable()
export class PlatformTenantsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly addonLifecycle: AddonLifecycleService,
    private readonly periods: AddonPeriodHistoryService,
    private readonly transactionalEmail: TransactionalEmailService,
  ) {}

  async list(query: ListPlatformTenantsQuery) {
    const page = query.page;
    const limit = query.limit;
    const sort = this.resolveSort(query);
    const where = await this.buildWhere(query);

    const [total, counters, pageIds] = await Promise.all([
      this.prisma.tenant.count({ where }),
      this.getCounters(),
      this.resolvePageIds(where, sort, page, limit),
    ]);

    const rows =
      pageIds.length === 0
        ? []
        : await this.prisma.tenant.findMany({
            where: { id: { in: pageIds } },
            include: {
              memberships: {
                where: { isOwner: true, deletedAt: null },
                take: 1,
                select: {
                  user: { select: { email: true } },
                },
              },
              _count: {
                select: {
                  memberships: {
                    where: {
                      deletedAt: null,
                      status: { in: ACTIVE_MEMBERSHIP_STATUSES },
                    },
                  },
                  addons: {
                    where: { status: { in: ENTITLED_ADDON_STATUSES } },
                  },
                },
              },
            },
          });

    const byId = new Map(rows.map((row) => [row.id, row]));
    const ordered = pageIds
      .map((id) => byId.get(id))
      .filter((row): row is (typeof rows)[number] => Boolean(row));

    const mrrByTenant = await this.mrrByTenantIds(pageIds);

    return {
      ...paginate(
        ordered.map((row) => this.toListItem(row, mrrByTenant.get(row.id) ?? 0)),
        total,
        page,
        limit,
      ),
      counters,
    };
  }

  async getById(id: string): Promise<PlatformTenantDetail> {
    const tenant = await this.prisma.tenant.findFirst({
      where: { id, deletedAt: null },
      include: {
        memberships: {
          where: { deletedAt: null },
          include: {
            user: {
              select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                lastLoginAt: true,
                emailVerified: true,
                deletedAt: true,
              },
            },
            roles: {
              include: {
                role: { select: { name: true, slug: true } },
              },
            },
          },
          orderBy: [{ isOwner: 'desc' }, { joinedAt: 'asc' }],
        },
        addons: {
          include: {
            addon: {
              select: {
                slug: true,
                name: true,
                price: true,
                isCore: true,
              },
            },
            subscription: {
              select: {
                id: true,
                status: true,
                currentPeriodStart: true,
                currentPeriodEnd: true,
              },
            },
            periods: {
              orderBy: [{ startsAt: 'desc' }, { createdAt: 'desc' }],
              take: 50,
            },
          },
          orderBy: { installedAt: 'desc' },
        },
      },
    });

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    const entitledAddonCount = tenant.addons.filter((addon) =>
      ENTITLED_ADDON_STATUSES.includes(
        addon.status as (typeof ENTITLED_ADDON_STATUSES)[number],
      ),
    ).length;
    const userCount = tenant.memberships.filter(
      (membership) =>
        ACTIVE_MEMBERSHIP_STATUSES.includes(
          membership.status as (typeof ACTIVE_MEMBERSHIP_STATUSES)[number],
        ) && !membership.user.deletedAt,
    ).length;
    const planMrr = tenant.addons.reduce((sum, row) => {
      if (
        !PAID_ADDON_STATUSES.includes(
          row.status as (typeof PAID_ADDON_STATUSES)[number],
        ) ||
        row.addon.isCore
      ) {
        return sum;
      }
      return sum + decimalToNumber(row.addon.price);
    }, 0);
    const owner = tenant.memberships.find((membership) => membership.isOwner);
    const userIds = tenant.memberships.map((membership) => membership.user.id);
    const [usage, activity, sessions, overdue, sessionCounts] = await Promise.all([
      this.collectUsage(id),
      this.collectActivity(id),
      this.collectSessions(id),
      this.prisma.addonSubscription.count({
        where: {
          tenantId: id,
          status: { in: BILLING_OVERDUE_STATUSES },
        },
      }),
      userIds.length === 0
        ? Promise.resolve([])
        : this.prisma.userSession.groupBy({
            by: ['userId'],
            where: { tenantId: id, userId: { in: userIds } },
            _count: { _all: true },
            _max: { lastActiveAt: true },
            orderBy: { userId: 'asc' },
          }),
    ]);

    const sessionCountByUser = new Map(
      sessionCounts.map((row) => [row.userId, row._count._all]),
    );
    const lastActiveByUser = new Map(
      sessionCounts.map((row) => [
        row.userId,
        row._max.lastActiveAt?.toISOString() ?? null,
      ]),
    );

    return {
      id: tenant.id,
      name: tenant.name,
      slug: tenant.slug,
      status: tenant.status,
      planMrr,
      addonCount: entitledAddonCount,
      userCount,
      createdAt: tenant.createdAt.toISOString(),
      trialEndsAt: tenant.trialEndsAt?.toISOString() ?? null,
      ownerEmail: owner?.user.email ?? tenant.memberships[0]?.user.email ?? null,
      users: tenant.memberships
        .filter((membership) => !membership.user.deletedAt)
        .map((membership) => ({
          id: membership.user.id,
          membershipId: membership.id,
          name: displayName(
            membership.user.firstName,
            membership.user.lastName,
            membership.user.email,
          ),
          email: membership.user.email,
          status: membership.status,
          isOwner: membership.isOwner,
          roles: membership.roles
            .map((assignment) => assignment.role.name)
            .filter((name) => !/^addon:/i.test(name)),
          lastLoginAt: membership.user.lastLoginAt?.toISOString() ?? null,
          lastActiveAt: lastActiveByUser.get(membership.user.id) ?? null,
          joinedAt: membership.joinedAt.toISOString(),
          emailVerified: membership.user.emailVerified,
          sessionCount: sessionCountByUser.get(membership.user.id) ?? 0,
        })),
      addons: tenant.addons.map((row) => {
        const periodStartsAt =
          row.subscription?.currentPeriodStart ??
          row.activatedAt ??
          row.installedAt;
        const periodEndsAt =
          row.subscription?.currentPeriodEnd ??
          row.trialEndsAt ??
          row.graceEndsAt ??
          null;
        return {
          id: row.id,
          slug: row.addon.slug,
          name: row.addon.name,
          status: commercialAddonStatus(row),
          price: decimalToNumber(row.addon.price),
          isCore: row.addon.isCore,
          trialEndsAt: row.trialEndsAt?.toISOString() ?? null,
          graceEndsAt: row.graceEndsAt?.toISOString() ?? null,
          activatedAt: row.activatedAt?.toISOString() ?? null,
          currentPeriodStart:
            row.subscription?.currentPeriodStart?.toISOString() ?? null,
          currentPeriodEnd:
            row.subscription?.currentPeriodEnd?.toISOString() ?? null,
          periodStartsAt: periodStartsAt.toISOString(),
          periodEndsAt: periodEndsAt?.toISOString() ?? null,
          subscriptionStatus: row.subscription?.status ?? null,
          installedAt: row.installedAt.toISOString(),
          metrics: usage[row.addon.slug] ?? [],
          history: row.periods.map(mapAddonPeriod),
        };
      }),
      activity,
      sessions,
      health: {
        trialExpired: Boolean(
          tenant.status === 'trial' &&
            tenant.trialEndsAt &&
            tenant.trialEndsAt.getTime() < Date.now(),
        ),
        billingOverdue: overdue > 0,
        lastSeenAt: sessions[0]?.lastActiveAt ?? null,
        activeSessions: sessions.length,
      },
    };
  }

  async update(id: string, input: UpdatePlatformTenantInput) {
    const tenant = await this.prisma.tenant.findFirst({
      where: { id, deletedAt: null },
    });
    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    const data: Prisma.TenantUpdateInput = {};

    if (input.extendTrialDays) {
      if (tenant.status === 'cancelled') {
        throw new BadRequestException('Cannot extend a cancelled workspace');
      }
      const now = new Date();
      const base =
        tenant.trialEndsAt && tenant.trialEndsAt.getTime() > now.getTime()
          ? tenant.trialEndsAt
          : now;
      const next = new Date(base);
      next.setUTCDate(next.getUTCDate() + input.extendTrialDays);
      data.trialEndsAt = next;
      if (tenant.status === 'suspended') {
        data.status = 'trial';
      } else if (tenant.status !== 'active') {
        data.status = 'trial';
      }
    }

    if (input.status) {
      data.status = input.status;
    }

    await this.prisma.tenant.update({
      where: { id },
      data,
    });

    return this.getById(id);
  }

  async manageAddon(
    tenantId: string,
    slug: string,
    input: UpdatePlatformTenantAddonInput,
    actor: { userId: string; email: string },
  ) {
    const tenantAddon = await this.prisma.tenantAddon.findFirst({
      where: { tenantId, addon: { slug }, tenant: { deletedAt: null } },
      include: {
        addon: { select: { slug: true, name: true, isCore: true } },
        subscription: true,
      },
    });

    if (!tenantAddon) {
      throw new NotFoundException('Addon is not installed on this workspace');
    }

    if (tenantAddon.addon.isCore && input.status === 'cancelled') {
      throw new BadRequestException('Core addons cannot be cancelled');
    }

    const adminActor = await this.resolveAdminActor(actor);

    const currentStatus = commercialAddonStatus(tenantAddon);

    if (input.status && input.status !== currentStatus) {
      await this.applyAddonStatus(tenantId, slug, input.status);
    }

    const latest = await this.prisma.tenantAddon.findFirstOrThrow({
      where: { id: tenantAddon.id },
      include: { subscription: true },
    });

    if (input.extendDays || input.periodEndsAt) {
      const now = new Date();
      const previousEnd =
        latest.subscription?.currentPeriodEnd ??
        latest.trialEndsAt ??
        latest.graceEndsAt ??
        null;
      const base =
        previousEnd && previousEnd.getTime() > now.getTime()
          ? previousEnd
          : now;
      const nextEnd = input.periodEndsAt ?? addUtcDays(base, input.extendDays!);

      if (Number.isNaN(nextEnd.getTime())) {
        throw new BadRequestException('Invalid expiration date');
      }

      const startsAt =
        previousEnd && previousEnd.getTime() > now.getTime()
          ? previousEnd
          : now;

      if (latest.subscription) {
        await this.prisma.addonSubscription.update({
          where: { id: latest.subscription.id },
          data: {
            currentPeriodStart: startsAt,
            currentPeriodEnd: nextEnd,
            status:
              latest.subscription.status === 'cancelled' ||
              latest.subscription.status === 'incomplete'
                ? 'active'
                : latest.subscription.status,
          },
        });
      }

      await this.prisma.tenantAddon.update({
        where: { id: latest.id },
        data: {
          trialEndsAt:
            latest.status === 'trial' || !latest.subscription
              ? nextEnd
              : latest.trialEndsAt,
          graceEndsAt: latest.status === 'grace' ? nextEnd : latest.graceEndsAt,
        },
      });

      await this.periods.record({
        tenantId,
        tenantAddonId: latest.id,
        addonSubscriptionId: latest.subscription?.id ?? null,
        source: 'admin_extend',
        startsAt,
        endsAt: nextEnd,
        actor: adminActor,
        note:
          input.note ??
          (input.extendDays
            ? `Extended by ${input.extendDays} day(s)`
            : 'Expiration updated'),
      });

      if (latest.subscription) {
        const owner = await this.prisma.tenantMembership.findFirst({
          where: { tenantId, isOwner: true, deletedAt: null },
          include: { user: { select: { email: true, firstName: true, lastName: true } } },
        });
        const billingCustomer = await this.prisma.billingCustomer.findFirst({
          where: { tenantId },
          select: { email: true },
        });
        const recipientEmail =
          owner?.user.email ?? billingCustomer?.email ?? adminActor.email;
        const recipientName = owner?.user
          ? [owner.user.firstName, owner.user.lastName]
              .filter(Boolean)
              .join(' ')
              .trim() || owner.user.email
          : adminActor.name;

        const extendDays =
          input.extendDays ??
          Math.max(
            1,
            Math.ceil(
              (nextEnd.getTime() - startsAt.getTime()) / (24 * 60 * 60 * 1000),
            ),
          );
        const termMonths = Math.max(1, Math.round(extendDays / 30));

        void this.transactionalEmail
          .sendAddonSubscriptionConfirmation({
            tenantId,
            tenantAddonId: latest.id,
            addonSubscriptionId: latest.subscription.id,
            addonSlug: tenantAddon.addon.slug,
            addonName: tenantAddon.addon.name,
            termMonths,
            termLabel: `${extendDays} day(s)`,
            amount: 0,
            periodStart: startsAt,
            periodEnd: nextEnd,
            recipientEmail,
            recipientName,
            triggerKey: 'addon_admin_extend',
          })
          .catch(() => undefined);
      }
    } else if (input.status) {
      const startsAt =
        latest.subscription?.currentPeriodStart ??
        latest.activatedAt ??
        latest.installedAt;
      const endsAt =
        latest.subscription?.currentPeriodEnd ??
        latest.trialEndsAt ??
        latest.graceEndsAt ??
        null;
      await this.periods.record({
        tenantId,
        tenantAddonId: latest.id,
        addonSubscriptionId: latest.subscription?.id ?? null,
        source: 'admin_status',
        startsAt,
        endsAt,
        actor: adminActor,
        note: input.note ?? `Status set to ${input.status}`,
      });
    }

    return this.getById(tenantId);
  }

  private async applyAddonStatus(
    tenantId: string,
    slug: string,
    status: UpdatePlatformTenantAddonInput['status'],
  ) {
    if (!status) {
      return;
    }

    switch (status) {
      case 'active':
        await this.addonLifecycle.activate(tenantId, slug, {
          skipBillingCheck: true,
        });
        return;
      case 'expired':
        await this.addonLifecycle.deactivate(tenantId, slug);
        return;
      case 'cancelled':
        await this.addonLifecycle.markCancelled(tenantId, slug);
        return;
      case 'trial':
        await this.prisma.tenantAddon.updateMany({
          where: { tenantId, addon: { slug } },
          data: {
            status: 'trial',
            deactivatedAt: null,
          },
        });
        return;
      default:
        throw new BadRequestException(`Unsupported addon status "${status}"`);
    }
  }

  private async resolveAdminActor(actor: { userId: string; email: string }) {
    const admin = await this.prisma.adminUser.findUnique({
      where: { id: actor.userId },
      select: { id: true, email: true, firstName: true, lastName: true },
    });

    if (!admin) {
      return {
        email: actor.email,
        name: actor.email,
      };
    }

    return {
      adminUserId: admin.id,
      email: admin.email,
      name: displayName(admin.firstName, admin.lastName, admin.email),
    };
  }

  async getCounters(): Promise<PlatformTenantCounters> {
    const weekAgo = new Date();
    weekAgo.setUTCDate(weekAgo.getUTCDate() - 7);

    const [grouped, createdThisWeek, trialTenants, overdueGroups] =
      await Promise.all([
        this.prisma.tenant.groupBy({
          by: ['status'],
          where: { deletedAt: null },
          _count: { _all: true },
        }),
        this.prisma.tenant.count({
          where: { deletedAt: null, createdAt: { gte: weekAgo } },
        }),
        this.prisma.tenant.findMany({
          where: {
            deletedAt: null,
            status: 'trial',
            trialEndsAt: { not: null },
          },
          select: { trialEndsAt: true },
        }),
        this.prisma.addonSubscription.groupBy({
          by: ['tenantId'],
          where: {
            status: { in: BILLING_OVERDUE_STATUSES },
            tenant: { deletedAt: null },
          },
        }),
      ]);

    const countByStatus = {
      active: 0,
      trial: 0,
      suspended: 0,
      cancelled: 0,
    };
    let total = 0;
    for (const row of grouped) {
      total += row._count._all;
      if (row.status in countByStatus) {
        countByStatus[row.status as keyof typeof countByStatus] =
          row._count._all;
      }
    }

    const now = Date.now();
    const remainingDays = trialTenants
      .map((tenant) =>
        Math.ceil((tenant.trialEndsAt!.getTime() - now) / 86_400_000),
      )
      .filter((days) => days > 0);
    const avgTrialDaysLeft =
      remainingDays.length === 0
        ? null
        : Math.round(
            remainingDays.reduce((sum, days) => sum + days, 0) /
              remainingDays.length,
          );

    return {
      total,
      active: countByStatus.active,
      trial: countByStatus.trial,
      suspended: countByStatus.suspended,
      cancelled: countByStatus.cancelled,
      createdThisWeek,
      avgTrialDaysLeft,
      billingOverdue: overdueGroups.length,
    };
  }

  private resolveSort(query: ListPlatformTenantsQuery): TenantSort {
    if (query.performance === 'top-addons') {
      return 'addonCount:desc';
    }
    if (query.performance === 'top-mrr') {
      return 'mrr:desc';
    }
    if (query.performance === 'most-users') {
      return 'userCount:desc';
    }
    return query.sort ?? 'createdAt:desc';
  }

  private async buildWhere(
    query: ListPlatformTenantsQuery,
  ): Promise<Prisma.TenantWhereInput> {
    const search = query.search?.trim();
    const where: Prisma.TenantWhereInput = {
      deletedAt: null,
      ...(query.status ? { status: query.status } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { slug: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const minAddons = query.minAddons ?? 0;
    if (minAddons > 0) {
      const grouped = await this.prisma.tenantAddon.groupBy({
        by: ['tenantId'],
        where: {
          status: { in: ENTITLED_ADDON_STATUSES },
          tenant: where,
        },
        _count: { tenantId: true },
        having: {
          tenantId: { _count: { gte: minAddons } },
        },
      });
      where.id = { in: grouped.map((row) => row.tenantId) };
    }

    return where;
  }

  private async resolvePageIds(
    where: Prisma.TenantWhereInput,
    sort: TenantSort,
    page: number,
    limit: number,
  ): Promise<string[]> {
    const skip = (page - 1) * limit;

    if (sort === 'mrr:desc' || sort === 'mrr:asc') {
      return this.pageIdsByMrr(
        where,
        skip,
        limit,
        sort === 'mrr:desc' ? 'desc' : 'asc',
      );
    }

    if (sort === 'addonCount:desc' || sort === 'addonCount:asc') {
      return this.pageIdsByAddonCount(
        where,
        skip,
        limit,
        sort === 'addonCount:desc' ? 'desc' : 'asc',
      );
    }

    if (sort === 'userCount:desc' || sort === 'userCount:asc') {
      return this.pageIdsByUserCount(
        where,
        skip,
        limit,
        sort === 'userCount:desc' ? 'desc' : 'asc',
      );
    }

    const orderBy = this.toPrismaOrder(sort);
    const rows = await this.prisma.tenant.findMany({
      where,
      select: { id: true },
      orderBy,
      skip,
      take: limit,
    });
    return rows.map((row) => row.id);
  }

  private toPrismaOrder(sort: TenantSort): Prisma.TenantOrderByWithRelationInput[] {
    switch (sort) {
      case 'name:asc':
        return [{ name: 'asc' }];
      case 'name:desc':
        return [{ name: 'desc' }];
      case 'createdAt:asc':
        return [{ createdAt: 'asc' }];
      case 'createdAt:desc':
      default:
        return [{ createdAt: 'desc' }];
    }
  }

  private async pageIdsByAddonCount(
    where: Prisma.TenantWhereInput,
    skip: number,
    take: number,
    direction: 'asc' | 'desc',
  ): Promise<string[]> {
    const grouped = await this.prisma.tenantAddon.groupBy({
      by: ['tenantId'],
      where: {
        status: { in: ENTITLED_ADDON_STATUSES },
        tenant: where,
      },
      _count: { _all: true },
      orderBy: { tenantId: 'asc' },
    });
    return this.pageIdsByCountMap(
      where,
      skip,
      take,
      direction,
      grouped.map((row) => [row.tenantId, row._count._all] as const),
    );
  }

  private async pageIdsByUserCount(
    where: Prisma.TenantWhereInput,
    skip: number,
    take: number,
    direction: 'asc' | 'desc',
  ): Promise<string[]> {
    const grouped = await this.prisma.tenantMembership.groupBy({
      by: ['tenantId'],
      where: {
        deletedAt: null,
        status: { in: ACTIVE_MEMBERSHIP_STATUSES },
        tenant: where,
      },
      _count: { _all: true },
      orderBy: { tenantId: 'asc' },
    });
    return this.pageIdsByCountMap(
      where,
      skip,
      take,
      direction,
      grouped.map((row) => [row.tenantId, row._count._all] as const),
    );
  }

  private async pageIdsByCountMap(
    where: Prisma.TenantWhereInput,
    skip: number,
    take: number,
    direction: 'asc' | 'desc',
    counts: ReadonlyArray<readonly [string, number]>,
  ): Promise<string[]> {
    const tenants = await this.prisma.tenant.findMany({
      where,
      select: { id: true },
    });
    const countById = new Map(counts);
    return tenants
      .map((tenant) => tenant.id)
      .sort((a, b) => {
        const diff = (countById.get(a) ?? 0) - (countById.get(b) ?? 0);
        return direction === 'desc' ? -diff : diff;
      })
      .slice(skip, skip + take);
  }

  private async pageIdsByMrr(
    where: Prisma.TenantWhereInput,
    skip: number,
    take: number,
    direction: 'asc' | 'desc',
  ): Promise<string[]> {
    const tenants = await this.prisma.tenant.findMany({
      where,
      select: { id: true },
    });
    const ids = tenants.map((tenant) => tenant.id);
    if (ids.length === 0) {
      return [];
    }

    const mrrByTenant = await this.mrrByTenantIds(ids);
    return [...ids]
      .sort((a, b) => {
        const diff = (mrrByTenant.get(a) ?? 0) - (mrrByTenant.get(b) ?? 0);
        return direction === 'desc' ? -diff : diff;
      })
      .slice(skip, skip + take);
  }

  private async mrrByTenantIds(ids: string[]): Promise<Map<string, number>> {
    const mrrByTenant = new Map<string, number>();
    for (const id of ids) {
      mrrByTenant.set(id, 0);
    }
    if (ids.length === 0) {
      return mrrByTenant;
    }

    const rows = await this.prisma.tenantAddon.findMany({
      where: {
        tenantId: { in: ids },
        status: { in: PAID_ADDON_STATUSES },
        addon: { isCore: false },
      },
      select: {
        tenantId: true,
        addon: { select: { price: true } },
      },
    });

    for (const row of rows) {
      mrrByTenant.set(
        row.tenantId,
        (mrrByTenant.get(row.tenantId) ?? 0) + decimalToNumber(row.addon.price),
      );
    }

    return mrrByTenant;
  }

  private toListItem(
    row: TenantListRow,
    planMrr: number,
  ): PlatformTenantListItem {
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      status: row.status,
      planMrr,
      addonCount: row._count.addons,
      userCount: row._count.memberships,
      createdAt: row.createdAt.toISOString(),
      trialEndsAt: row.trialEndsAt?.toISOString() ?? null,
      ownerEmail: row.memberships[0]?.user.email ?? null,
    };
  }

  private async collectUsage(
    tenantId: string,
  ): Promise<Record<string, Array<{ label: string; value: number }>>> {
    const [
      properties,
      listings,
      contacts,
      leads,
      invoices,
      payments,
      employees,
      leaveApps,
      payrollRuns,
      projects,
      calendar,
      visits,
      journals,
      mediaFiles,
    ] = await Promise.all([
      this.prisma.property.count({ where: { tenantId, deletedAt: null } }),
      this.prisma.propertyListing.count({ where: { tenantId } }),
      this.prisma.crmContact.count({ where: { tenantId, deletedAt: null } }),
      this.prisma.crmLead.count({ where: { tenantId, deletedAt: null } }),
      this.prisma.crmInvoice.count({ where: { tenantId, deletedAt: null } }),
      this.prisma.crmPayment.count({ where: { tenantId } }),
      this.prisma.hrEmployee.count({ where: { tenantId, deletedAt: null } }),
      this.prisma.hrLeaveApplication.count({ where: { tenantId } }),
      this.prisma.payrollRun.count({ where: { tenantId } }),
      this.prisma.project.count({ where: { tenantId } }),
      this.prisma.calendarEntry.count({ where: { tenantId } }),
      this.prisma.propertyAgentVisit.count({ where: { tenantId } }),
      this.prisma.accountingJournalEntry.count({ where: { tenantId } }),
      this.prisma.tenantMediaFile.count({ where: { tenantId } }),
    ]);

    return {
      properties: [
        { label: 'Properties', value: properties },
        { label: 'Listings', value: listings },
      ],
      crm: [
        { label: 'Contacts', value: contacts },
        { label: 'Leads', value: leads },
        { label: 'Invoices', value: invoices },
        { label: 'Payments', value: payments },
      ],
      accounting: [{ label: 'Journal entries', value: journals }],
      hr: [{ label: 'Employees', value: employees }],
      leave: [{ label: 'Leave requests', value: leaveApps }],
      payroll: [{ label: 'Payroll runs', value: payrollRuns }],
      projects: [{ label: 'Projects', value: projects }],
      calendar: [{ label: 'Events', value: calendar }],
      agents: [{ label: 'Site visits', value: visits }],
      media: [{ label: 'Files', value: mediaFiles }],
    };
  }

  private async collectActivity(
    tenantId: string,
  ): Promise<PlatformTenantActivity[]> {
    const take = 8;
    const [
      properties,
      listings,
      contacts,
      leads,
      invoices,
      payments,
      employees,
      leaveApps,
      payrollRuns,
      projects,
      calendar,
      visits,
      journals,
      addons,
    ] = await Promise.all([
      this.prisma.property.findMany({
        where: { tenantId, deletedAt: null },
        orderBy: { createdAt: 'desc' },
        take,
        select: { id: true, name: true, createdAt: true },
      }),
      this.prisma.propertyListing.findMany({
        where: { tenantId },
        orderBy: { createdAt: 'desc' },
        take,
        select: { id: true, title: true, createdAt: true },
      }),
      this.prisma.crmContact.findMany({
        where: { tenantId, deletedAt: null },
        orderBy: { createdAt: 'desc' },
        take,
        select: { id: true, firstName: true, lastName: true, email: true, createdAt: true },
      }),
      this.prisma.crmLead.findMany({
        where: { tenantId, deletedAt: null },
        orderBy: { createdAt: 'desc' },
        take,
        select: { id: true, title: true, createdAt: true },
      }),
      this.prisma.crmInvoice.findMany({
        where: { tenantId, deletedAt: null },
        orderBy: { createdAt: 'desc' },
        take,
        select: { id: true, invoiceNumber: true, title: true, createdAt: true },
      }),
      this.prisma.crmPayment.findMany({
        where: { tenantId },
        orderBy: { createdAt: 'desc' },
        take,
        select: { id: true, amount: true, status: true, createdAt: true },
      }),
      this.prisma.hrEmployee.findMany({
        where: { tenantId, deletedAt: null },
        orderBy: { createdAt: 'desc' },
        take,
        select: { id: true, firstName: true, lastName: true, createdAt: true },
      }),
      this.prisma.hrLeaveApplication.findMany({
        where: { tenantId },
        orderBy: { createdAt: 'desc' },
        take,
        select: {
          id: true,
          leaveType: true,
          status: true,
          createdAt: true,
          employee: { select: { firstName: true, lastName: true } },
        },
      }),
      this.prisma.payrollRun.findMany({
        where: { tenantId },
        orderBy: { createdAt: 'desc' },
        take,
        select: { id: true, label: true, status: true, createdAt: true },
      }),
      this.prisma.project.findMany({
        where: { tenantId },
        orderBy: { createdAt: 'desc' },
        take,
        select: { id: true, name: true, status: true, createdAt: true },
      }),
      this.prisma.calendarEntry.findMany({
        where: { tenantId },
        orderBy: { createdAt: 'desc' },
        take,
        select: { id: true, title: true, createdAt: true },
      }),
      this.prisma.propertyAgentVisit.findMany({
        where: { tenantId },
        orderBy: { visitedAt: 'desc' },
        take,
        select: {
          id: true,
          outcome: true,
          visitedAt: true,
          agent: { select: { firstName: true, lastName: true } },
        },
      }),
      this.prisma.accountingJournalEntry.findMany({
        where: { tenantId },
        orderBy: { createdAt: 'desc' },
        take,
        select: { id: true, entryNumber: true, description: true, createdAt: true },
      }),
      this.prisma.tenantAddon.findMany({
        where: { tenantId },
        orderBy: { installedAt: 'desc' },
        take,
        select: {
          id: true,
          status: true,
          installedAt: true,
          addon: { select: { name: true, slug: true } },
        },
      }),
    ]);

    const items: PlatformTenantActivity[] = [
      ...properties.map((row) =>
        this.activityItem(row.id, row.createdAt, 'properties', 'property', `Listed ${row.name}`),
      ),
      ...listings.map((row) =>
        this.activityItem(row.id, row.createdAt, 'properties', 'listing', `Published ${row.title}`),
      ),
      ...contacts.map((row) =>
        this.activityItem(
          row.id,
          row.createdAt,
          'crm',
          'contact',
          `Added contact ${displayName(row.firstName, row.lastName, row.email ?? 'record')}`,
        ),
      ),
      ...leads.map((row) =>
        this.activityItem(row.id, row.createdAt, 'crm', 'lead', `Opened lead ${row.title}`),
      ),
      ...invoices.map((row) =>
        this.activityItem(
          row.id,
          row.createdAt,
          'crm',
          'invoice',
          `Invoice ${row.invoiceNumber} · ${row.title}`,
        ),
      ),
      ...payments.map((row) =>
        this.activityItem(
          row.id,
          row.createdAt,
          'crm',
          'payment',
          `Payment ${row.status} · ₦${decimalToNumber(row.amount).toLocaleString()}`,
        ),
      ),
      ...employees.map((row) =>
        this.activityItem(
          row.id,
          row.createdAt,
          'hr',
          'employee',
          `Onboarded ${row.firstName} ${row.lastName}`.trim(),
        ),
      ),
      ...leaveApps.map((row) =>
        this.activityItem(
          row.id,
          row.createdAt,
          'leave',
          'leave',
          `${row.employee.firstName} ${row.employee.lastName} requested ${row.leaveType} (${row.status})`,
        ),
      ),
      ...payrollRuns.map((row) =>
        this.activityItem(
          row.id,
          row.createdAt,
          'payroll',
          'payroll',
          `Payroll ${row.label || 'run'} · ${row.status}`,
        ),
      ),
      ...projects.map((row) =>
        this.activityItem(
          row.id,
          row.createdAt,
          'projects',
          'project',
          `Project ${row.name} · ${row.status}`,
        ),
      ),
      ...calendar.map((row) =>
        this.activityItem(row.id, row.createdAt, 'calendar', 'event', `Scheduled ${row.title}`),
      ),
      ...visits.map((row) =>
        this.activityItem(
          row.id,
          row.visitedAt,
          'agents',
          'visit',
          `${displayName(row.agent.firstName, row.agent.lastName, 'Agent')} visit · ${row.outcome}`,
        ),
      ),
      ...journals.map((row) =>
        this.activityItem(
          row.id,
          row.createdAt,
          'accounting',
          'journal',
          `Journal ${row.entryNumber} · ${row.description}`,
        ),
      ),
      ...addons.map((row) =>
        this.activityItem(
          row.id,
          row.installedAt,
          row.addon.slug,
          'addon',
          `${row.addon.name} ${row.status}`,
          null,
          row.addon.slug,
        ),
      ),
    ];

    return items
      .sort((a, b) => b.at.localeCompare(a.at))
      .slice(0, 40);
  }

  private activityItem(
    id: string,
    at: Date,
    addonSlug: string,
    type: string,
    title: string,
    actor: string | null = null,
    addonName?: string,
  ): PlatformTenantActivity {
    const labels: Record<string, string> = {
      properties: 'Properties',
      crm: 'CRM',
      accounting: 'Accounting',
      hr: 'HR',
      leave: 'Leave',
      payroll: 'Payroll',
      projects: 'Projects',
      calendar: 'Calendar',
      agents: 'Agents',
      media: 'Media',
    };
    return {
      id: `${type}-${id}`,
      at: at.toISOString(),
      addon: addonName ?? labels[addonSlug] ?? addonSlug,
      addonSlug,
      type,
      title,
      actor,
    };
  }

  private async collectSessions(
    tenantId: string,
  ): Promise<PlatformTenantSession[]> {
    const rows = await this.prisma.userSession.findMany({
      where: { tenantId },
      orderBy: { lastActiveAt: 'desc' },
      take: 12,
      select: {
        id: true,
        userId: true,
        deviceName: true,
        deviceType: true,
        ipAddress: true,
        lastActiveAt: true,
        user: { select: { email: true, firstName: true, lastName: true } },
      },
    });

    return rows.map((row) => ({
      id: row.id,
      userId: row.userId,
      userName: displayName(row.user.firstName, row.user.lastName, row.user.email),
      email: row.user.email,
      device: [row.deviceName, row.deviceType].filter(Boolean).join(' · ') || null,
      ipAddress: row.ipAddress,
      lastActiveAt: row.lastActiveAt.toISOString(),
    }));
  }
}
