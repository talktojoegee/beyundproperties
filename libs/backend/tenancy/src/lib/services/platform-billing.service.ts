import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '@saas/database';
import { ListPlatformBillingLedgerQuery } from '@saas/validation';
import { PlatformSettingsService } from './platform-settings.service';

const DAY_MS = 86_400_000;

type CommercialStatus = 'active' | 'trial' | 'expired' | 'cancelled';

type LedgerRow = {
  id: string;
  tenantId: string;
  tenantName: string;
  tenantSlug: string;
  addonSlug: string;
  addonName: string;
  isCore: boolean;
  amount: number;
  provider: string | null;
  status: CommercialStatus;
  billingStatus: string | null;
  periodStartsAt: string;
  periodEndsAt: string | null;
  updatedAt: string;
};

function commercialAddonStatus(row: {
  status: string;
  trialEndsAt: Date | null;
  subscription?: { currentPeriodEnd: Date | null } | null;
}): CommercialStatus {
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

function decimalToNumber(value: { toString(): string } | number | null): number {
  if (value == null) {
    return 0;
  }
  const parsed = Number(typeof value === 'number' ? value : value.toString());
  return Number.isFinite(parsed) ? parsed : 0;
}

function emptyMix() {
  return { active: 0, trial: 0, expired: 0, cancelled: 0 };
}

function mixFrom(rows: LedgerRow[]) {
  const mix = emptyMix();
  for (const row of rows) {
    mix[row.status] += 1;
  }
  return mix;
}

function matchesWindow(
  row: LedgerRow,
  window: ListPlatformBillingLedgerQuery['window'],
) {
  const now = Date.now();
  if (!window) {
    return true;
  }
  if (window === 'updated-30d') {
    return new Date(row.updatedAt).getTime() >= now - 30 * DAY_MS;
  }
  if (!row.periodEndsAt) {
    return window !== 'overdue';
  }
  const end = new Date(row.periodEndsAt).getTime();
  if (window === 'overdue') {
    return end < now && row.status !== 'cancelled';
  }
  if (window === 'expiring-14d') {
    return end >= now && end <= now + 14 * DAY_MS;
  }
  if (window === 'expiring-30d') {
    return end >= now && end <= now + 30 * DAY_MS;
  }
  return true;
}

function matchesLedgerQuery(
  row: LedgerRow,
  query: ListPlatformBillingLedgerQuery,
) {
  const search = query.search?.trim().toLowerCase();
  if (search) {
    const hay =
      `${row.tenantName} ${row.tenantSlug} ${row.addonName} ${row.addonSlug}`.toLowerCase();
    if (!hay.includes(search)) {
      return false;
    }
  }
  if (query.status && row.status !== query.status) {
    return false;
  }
  if (query.provider === 'none' && row.provider) {
    return false;
  }
  if (
    query.provider &&
    query.provider !== 'none' &&
    row.provider !== query.provider
  ) {
    return false;
  }
  if (query.addon && row.addonSlug !== query.addon) {
    return false;
  }
  return matchesWindow(row, query.window);
}

function sortLedger(
  rows: LedgerRow[],
  sort: ListPlatformBillingLedgerQuery['sort'],
) {
  const next = [...rows];
  next.sort((a, b) => {
    if (sort === 'tenant') {
      return a.tenantName.localeCompare(b.tenantName);
    }
    if (sort === 'mrr') {
      return b.amount - a.amount;
    }
    if (sort === 'end') {
      const ae = a.periodEndsAt
        ? new Date(a.periodEndsAt).getTime()
        : Number.MAX_SAFE_INTEGER;
      const be = b.periodEndsAt
        ? new Date(b.periodEndsAt).getTime()
        : Number.MAX_SAFE_INTEGER;
      return ae - be;
    }
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
  return next;
}

function renewalSnapshot(rows: LedgerRow[]) {
  const now = Date.now();
  const buckets = {
    overdue: 0,
    next7: 0,
    next14: 0,
    next30: 0,
    later: 0,
  };
  let expiringIn14Days = 0;
  let next: LedgerRow | null = null;

  for (const row of rows) {
    if (row.status === 'cancelled' || !row.periodEndsAt) {
      continue;
    }
    const end = new Date(row.periodEndsAt).getTime();
    const delta = end - now;
    if (delta < 0) {
      buckets.overdue += 1;
      continue;
    }
    if (delta <= 7 * DAY_MS) buckets.next7 += 1;
    else if (delta <= 14 * DAY_MS) buckets.next14 += 1;
    else if (delta <= 30 * DAY_MS) buckets.next30 += 1;
    else buckets.later += 1;

    if (delta <= 14 * DAY_MS) {
      expiringIn14Days += 1;
    }
    if (!next || end < new Date(next.periodEndsAt as string).getTime()) {
      next = row;
    }
  }

  return {
    buckets,
    expiringIn14Days,
    next: next
      ? {
          tenantName: next.tenantName,
          addonName: next.addonName,
          periodEndsAt: next.periodEndsAt,
        }
      : null,
  };
}

@Injectable()
export class PlatformBillingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly settings: PlatformSettingsService,
  ) {}

  async overview() {
    const [settings, rows, workspaceCount] = await Promise.all([
      this.settings.get(),
      this.loadLedgerRows(),
      this.prisma.tenant.count({ where: { deletedAt: null } }),
    ]);

    const mix = mixFrom(rows);
    const revenueByAddon = new Map<
      string,
      { slug: string; name: string; mrr: number; seats: number }
    >();
    const providerCounts = { paystack: 0, stripe: 0 };
    const addonOptions = new Map<string, string>();

    let mrr = 0;
    let paidSubscriptions = 0;
    let atRisk = 0;
    const thirtyDaysAgo = Date.now() - 30 * DAY_MS;

    for (const row of rows) {
      addonOptions.set(row.addonSlug, row.addonName);
      if (row.status === 'active' && !row.isCore) {
        mrr += row.amount;
        paidSubscriptions += 1;
        const bucket = revenueByAddon.get(row.addonSlug) ?? {
          slug: row.addonSlug,
          name: row.addonName,
          mrr: 0,
          seats: 0,
        };
        bucket.mrr += row.amount;
        bucket.seats += 1;
        revenueByAddon.set(row.addonSlug, bucket);
      }

      if (
        row.billingStatus === 'past_due' ||
        row.billingStatus === 'unpaid' ||
        row.billingStatus === 'incomplete'
      ) {
        if (new Date(row.updatedAt).getTime() >= thirtyDaysAgo) {
          atRisk += 1;
        }
      }

      if (row.provider === 'paystack') providerCounts.paystack += 1;
      if (row.provider === 'stripe') providerCounts.stripe += 1;
    }

    const live = mix.active + mix.trial;
    const conversionRate = live > 0 ? Math.round((mix.active / live) * 100) : 0;
    const paystackEnabled = Boolean(
      this.config.get<string>('PAYSTACK_SECRET_KEY'),
    );
    const stripeEnabled = Boolean(this.config.get<string>('STRIPE_SECRET_KEY'));

    return {
      currency: settings.defaultCurrency,
      workspaceCount,
      kpis: {
        mrr: Math.round(mrr * 100) / 100,
        paidSubscriptions,
        conversionRate,
        liveEntitlements: live,
        installCount: rows.length,
        atRisk,
      },
      mix,
      providers: [
        {
          provider: 'paystack',
          name: 'Paystack',
          enabled: paystackEnabled,
          subscriptionCount: providerCounts.paystack,
          role: 'Primary checkout for NGN cards and transfers',
        },
        {
          provider: 'stripe',
          name: 'Stripe',
          enabled: stripeEnabled,
          subscriptionCount: providerCounts.stripe,
          role: 'Alternate rail for international cards',
        },
      ],
      revenueByAddon: [...revenueByAddon.values()]
        .sort((a, b) => b.mrr - a.mrr)
        .slice(0, 10),
      addonOptions: [...addonOptions.entries()]
        .sort((a, b) => a[1].localeCompare(b[1]))
        .map(([slug, name]) => ({ slug, name })),
      renewal: renewalSnapshot(rows),
    };
  }

  async listLedger(query: ListPlatformBillingLedgerQuery) {
    const rows = await this.loadLedgerRows();
    const filtered = sortLedger(
      rows.filter((row) => matchesLedgerQuery(row, query)),
      query.sort ?? 'updated',
    );

    const total = filtered.length;
    const limit = query.limit;
    const totalPages = Math.max(1, Math.ceil(total / limit) || 1);
    const page = Math.min(query.page, totalPages);
    const start = (page - 1) * limit;

    return {
      data: filtered.slice(start, start + limit),
      meta: { page, limit, total, totalPages },
      mix: mixFrom(filtered),
    };
  }

  private async loadLedgerRows(): Promise<LedgerRow[]> {
    const addons = await this.prisma.tenantAddon.findMany({
      include: {
        addon: {
          select: { slug: true, name: true, price: true, isCore: true },
        },
        tenant: { select: { id: true, name: true, slug: true } },
        subscription: {
          select: {
            id: true,
            provider: true,
            status: true,
            currentPeriodStart: true,
            currentPeriodEnd: true,
            updatedAt: true,
            createdAt: true,
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    return addons.map((row) => {
      const status = commercialAddonStatus(row);
      const amount = row.addon.isCore ? 0 : decimalToNumber(row.addon.price);
      return {
        id: row.id,
        tenantId: row.tenant.id,
        tenantName: row.tenant.name,
        tenantSlug: row.tenant.slug,
        addonSlug: row.addon.slug,
        addonName: row.addon.name,
        isCore: row.addon.isCore,
        amount,
        provider: row.subscription?.provider ?? null,
        status,
        billingStatus: row.subscription?.status ?? null,
        periodStartsAt:
          row.subscription?.currentPeriodStart?.toISOString() ??
          row.activatedAt?.toISOString() ??
          row.installedAt.toISOString(),
        periodEndsAt:
          row.subscription?.currentPeriodEnd?.toISOString() ??
          row.trialEndsAt?.toISOString() ??
          null,
        updatedAt: (row.subscription?.updatedAt ?? row.updatedAt).toISOString(),
      };
    });
  }
}
