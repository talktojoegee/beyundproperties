import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AddonEntitlementStatus,
  addAddonBillingMonths,
  CORE_ADDON_SLUGS,
  getAddonMarketing,
  isCoreAddonSlug,
  isReadableAddonEntitlement,
  isWritableAddonEntitlement,
  parseAddonBillingConfig,
  parseAddonBillingTermMonths,
  resolveEffectiveAddonStatus,
} from '@saas/constants';
import { Prisma, PrismaService } from '@saas/database';
import { AddonCatalogItem, TenantAddonSummary } from '@saas/domain-marketplace';
import {
  ListPlatformAddonCatalogQuery,
  UpdateAddonDependenciesInput,
  UpdateAddonDetailsInput,
  UpdateAddonPricingInput,
} from '@saas/validation';

type AddonWithRelations = {
  id: string;
  slug: string;
  name: string;
  version: string;
  description: string | null;
  price: { toString(): string };
  visibility: string;
  isCore: boolean;
  metadata: unknown;
  dependencies: Array<{ dependsOn: { slug: string } }>;
  dependents: Array<{ addon: { slug: string } }>;
};

@Injectable()
export class AddonCatalogService {
  constructor(private readonly prisma: PrismaService) {}

  async listCatalog(): Promise<AddonCatalogItem[]> {
    const addons = await this.prisma.addon.findMany({
      include: this.catalogIncludes(),
      orderBy: { name: 'asc' },
    });

    return addons.map((addon) => this.toCatalogItem(addon));
  }

  /**
   * Public marketing catalog (landing page). Returns only non-private addons
   * with live admin-managed pricing — no tenant/auth required.
   */
  async listPublicPricing(): Promise<
    Array<{
      slug: string;
      name: string;
      price: number;
      isCore: boolean;
    }>
  > {
    const addons = await this.prisma.addon.findMany({
      where: {
        visibility: { in: ['public', 'beta'] },
      },
      select: {
        slug: true,
        name: true,
        price: true,
        isCore: true,
      },
      orderBy: { name: 'asc' },
    });

    return addons.map((addon) => ({
      slug: addon.slug,
      name: addon.name,
      price: Number(addon.price) || 0,
      isCore: addon.isCore,
    }));
  }

  async getCatalogItem(slug: string): Promise<AddonCatalogItem> {
    const addon = await this.prisma.addon.findUnique({
      where: { slug },
      include: this.catalogIncludes(),
    });

    if (!addon) {
      throw new NotFoundException(`Addon "${slug}" not found`);
    }

    return this.toCatalogItem(addon);
  }

  async findBySlug(slug: string) {
    return this.prisma.addon.findUnique({
      where: { slug },
      include: {
        dependencies: {
          include: { dependsOn: true },
        },
      },
    });
  }

  async listTenantAddons(tenantId: string): Promise<TenantAddonSummary[]> {
    const rows = await this.prisma.tenantAddon.findMany({
      where: { tenantId },
      include: { addon: true, subscription: true },
      orderBy: { installedAt: 'desc' },
    });

    await this.persistExpiredAddonStatuses(rows);
    await this.persistMissingPaidPeriodEnds(rows);

    return rows.map((row) =>
      this.toTenantAddonSummary({
        ...row,
        status: resolveEffectiveAddonStatus(this.toEntitlementDates(row)),
      }),
    );
  }

  async getTenantAddon(tenantId: string, addonSlug: string) {
    const row = await this.prisma.tenantAddon.findFirst({
      where: {
        tenantId,
        addon: { slug: addonSlug },
      },
      include: { addon: true, subscription: true },
    });

    if (!row) {
      return null;
    }

    await this.persistExpiredAddonStatuses([row]);
    await this.persistMissingPaidPeriodEnds([row]);
    const effectiveStatus = resolveEffectiveAddonStatus(
      this.toEntitlementDates(row),
    );

    return {
      ...row,
      status: effectiveStatus as typeof row.status,
    };
  }

  async getActiveAddonSlugs(tenantId: string): Promise<string[]> {
    const rows = await this.prisma.tenantAddon.findMany({
      where: { tenantId },
      include: { addon: true, subscription: true },
    });

    await this.persistExpiredAddonStatuses(rows);
    await this.persistMissingPaidPeriodEnds(rows);

    const slugs = new Set<string>(CORE_ADDON_SLUGS);
    for (const row of rows) {
      if (isCoreAddonSlug(row.addon.slug)) {
        continue;
      }
      if (isReadableAddonEntitlement(this.toEntitlementDates(row))) {
        slugs.add(row.addon.slug);
      }
    }
    return Array.from(slugs);
  }

  isReadableStatus(
    status: string,
    trialEndsAt?: Date | string | null,
    graceEndsAt?: Date | string | null,
  ): boolean {
    return isReadableAddonEntitlement({ status, trialEndsAt, graceEndsAt });
  }

  isWritableStatus(
    status: string,
    trialEndsAt?: Date | string | null,
    graceEndsAt?: Date | string | null,
  ): boolean {
    return isWritableAddonEntitlement({ status, trialEndsAt, graceEndsAt });
  }

  toTenantAddonSummary(row: {
    id: string;
    status: string;
    config: unknown;
    trialEndsAt: Date | null;
    graceEndsAt: Date | null;
    installedAt: Date;
    activatedAt: Date | null;
    addon: { slug: string; name: string };
    subscription?: {
      id: string;
      status: string;
      currentPeriodEnd: Date | null;
    } | null;
  }): TenantAddonSummary {
    return {
      id: row.id,
      addonSlug: row.addon.slug,
      addonName: row.addon.name,
      status: resolveEffectiveAddonStatus(
        this.toEntitlementDates(row),
      ) as AddonEntitlementStatus,
      config: (row.config as Record<string, unknown>) ?? {},
      trialEndsAt: row.trialEndsAt?.toISOString() ?? null,
      graceEndsAt: row.graceEndsAt?.toISOString() ?? null,
      currentPeriodEnd:
        row.subscription?.currentPeriodEnd?.toISOString() ?? null,
      installedAt: row.installedAt.toISOString(),
      activatedAt: row.activatedAt?.toISOString() ?? null,
    };
  }

  private toEntitlementDates(row: {
    status: string;
    trialEndsAt: Date | null;
    graceEndsAt: Date | null;
    subscription?: { currentPeriodEnd: Date | null } | null;
  }) {
    return {
      status: row.status,
      trialEndsAt: row.trialEndsAt,
      graceEndsAt: row.graceEndsAt,
      currentPeriodEnd: row.subscription?.currentPeriodEnd ?? null,
    };
  }

  private async persistExpiredAddonStatuses(
    rows: Array<{
      id: string;
      status: string;
      trialEndsAt: Date | null;
      graceEndsAt: Date | null;
      subscription?: { currentPeriodEnd: Date | null } | null;
    }>,
  ): Promise<void> {
    const expiredIds = rows
      .filter((row) => {
        const slug =
          'addon' in row &&
          row.addon &&
          typeof row.addon === 'object' &&
          'slug' in row.addon
            ? String((row.addon as { slug?: string }).slug ?? '')
            : '';
        if (
          CORE_ADDON_SLUGS.includes(slug as (typeof CORE_ADDON_SLUGS)[number])
        ) {
          return false;
        }
        return (
          resolveEffectiveAddonStatus(this.toEntitlementDates(row)) !==
          row.status
        );
      })
      .map((row) => row.id);

    if (expiredIds.length === 0) {
      return;
    }

    await this.prisma.tenantAddon.updateMany({
      where: { id: { in: expiredIds } },
      data: {
        status: 'cancelled',
        deactivatedAt: new Date(),
      },
    });
  }

  private async persistMissingPaidPeriodEnds(
    rows: Array<{
      id: string;
      status: string;
      activatedAt: Date | null;
      trialEndsAt: Date | null;
      addon?: { metadata?: unknown } | null;
      subscription?: {
        id: string;
        status: string;
        currentPeriodEnd: Date | null;
        pendingTermMonths?: number | null;
      } | null;
    }>,
  ): Promise<void> {
    const now = new Date();

    for (const row of rows) {
      const subscription = row.subscription;
      if (
        row.status !== 'active' ||
        !subscription ||
        !['active', 'trialing'].includes(subscription.status) ||
        subscription.currentPeriodEnd
      ) {
        continue;
      }

      const start = row.activatedAt ?? now;
      const months = parseAddonBillingTermMonths(
        subscription.pendingTermMonths,
        1,
      );
      const currentPeriodEnd = addAddonBillingMonths(start, months);

      await this.prisma.addonSubscription.update({
        where: { id: subscription.id },
        data: { currentPeriodEnd },
      });
      subscription.currentPeriodEnd = currentPeriodEnd;

      if (row.trialEndsAt) {
        await this.prisma.tenantAddon.update({
          where: { id: row.id },
          data: { trialEndsAt: null },
        });
        row.trialEndsAt = null;
      }
    }
  }

  private catalogIncludes() {
    return {
      dependencies: {
        include: { dependsOn: true },
      },
      dependents: {
        include: { addon: true },
      },
    };
  }

  private toCatalogItem(addon: AddonWithRelations): AddonCatalogItem {
    const metadata = (addon.metadata as Record<string, unknown>) ?? {};
    const marketing = getAddonMarketing(addon.slug);
    const longDescription =
      typeof metadata['longDescription'] === 'string'
        ? metadata['longDescription']
        : marketing.longDescription;
    const businessBenefits = Array.isArray(metadata['businessBenefits'])
      ? metadata['businessBenefits'].filter(
          (item): item is string => typeof item === 'string',
        )
      : marketing.businessBenefits;

    const dependencySlugs = addon.dependencies.map((dep) => dep.dependsOn.slug);
    const dependentSlugs = addon.dependents.map((dep) => dep.addon.slug);
    const relatedAddons = [
      ...new Set([...dependencySlugs, ...dependentSlugs]),
    ].filter((slug) => slug !== addon.slug);
    const billing = parseAddonBillingConfig(metadata);

    return {
      id: addon.id,
      slug: addon.slug,
      name: addon.name,
      version: addon.version,
      description: addon.description,
      longDescription,
      businessBenefits,
      price: addon.price.toString(),
      visibility: addon.visibility,
      isCore: addon.isCore,
      dependencies: dependencySlugs,
      relatedAddons,
      billingInterval: billing.interval,
      trialDays: billing.trialDays,
      annualDiscountType: billing.annualDiscountType,
      annualDiscount: billing.annualDiscount,
    };
  }

  async listAdminCatalog() {
    return this.loadAdminCatalogItems();
  }

  async adminCatalogOverview() {
    const items = await this.loadAdminCatalogItems();
    const skuCount = items.length;
    const pricedCount = items.filter(
      (item) => !item.isCore && Number(item.price) > 0,
    ).length;
    const liveCount = items.reduce((sum, item) => sum + item.liveCount, 0);
    const installCount = items.reduce((sum, item) => sum + item.tenantCount, 0);
    const catalogMrr = items.reduce((sum, item) => sum + item.estimatedMrr, 0);
    const mix = items.reduce(
      (acc, item) => {
        acc.active += item.statusCounts.active;
        acc.trial += item.statusCounts.trial;
        acc.expired += item.statusCounts.expired;
        acc.cancelled += item.statusCounts.cancelled;
        return acc;
      },
      { active: 0, trial: 0, expired: 0, cancelled: 0 },
    );

    return {
      kpis: {
        skuCount,
        pricedCount,
        paidCoverage:
          skuCount > 0 ? Math.round((pricedCount / skuCount) * 100) : 0,
        catalogMrr: Math.round(catalogMrr * 100) / 100,
        liveCount,
        installCount,
        conversionRate:
          installCount > 0 ? Math.round((liveCount / installCount) * 100) : 0,
        workspaceCount: items[0]?.workspaceCount ?? 0,
      },
      mix,
      adoptionLeaders: [...items]
        .sort(
          (a, b) => b.liveCount - a.liveCount || b.tenantCount - a.tenantCount,
        )
        .slice(0, 8)
        .map((item) => ({
          name: item.name,
          liveCount: item.liveCount,
          attachRate: item.attachRate,
          estimatedMrr: item.estimatedMrr,
        })),
    };
  }

  async listAdminCatalogPage(query: ListPlatformAddonCatalogQuery) {
    const items = await this.loadAdminCatalogItems();
    const filtered = this.sortAdminCatalog(
      items.filter((item) => this.matchesAdminCatalogQuery(item, query)),
      query.sort ?? 'adoption',
    );
    const total = filtered.length;
    const limit = query.limit;
    const totalPages = Math.max(1, Math.ceil(total / limit) || 1);
    const page = Math.min(query.page, totalPages);
    const start = (page - 1) * limit;

    return {
      data: filtered.slice(start, start + limit),
      meta: { page, limit, total, totalPages },
    };
  }

  private async loadAdminCatalogItems() {
    const [addons, installs, workspaceCount] = await Promise.all([
      this.prisma.addon.findMany({
        include: this.catalogIncludes(),
        orderBy: { name: 'asc' },
      }),
      this.prisma.tenantAddon.findMany({
        select: {
          addonId: true,
          status: true,
          trialEndsAt: true,
          graceEndsAt: true,
          subscription: { select: { currentPeriodEnd: true } },
        },
      }),
      this.prisma.tenant.count({ where: { deletedAt: null } }),
    ]);

    const emptyMix = () => ({
      active: 0,
      trial: 0,
      expired: 0,
      cancelled: 0,
    });
    const mixByAddon = new Map<string, ReturnType<typeof emptyMix>>();

    for (const install of installs) {
      const mix = mixByAddon.get(install.addonId) ?? emptyMix();
      mix[this.toCommercialAddonStatus(install)] += 1;
      mixByAddon.set(install.addonId, mix);
    }

    return addons.map((addon) => {
      const mix = mixByAddon.get(addon.id) ?? emptyMix();
      const tenantCount = mix.active + mix.trial + mix.expired + mix.cancelled;
      const liveCount = mix.active + mix.trial;
      const price = Number(addon.price) || 0;
      return {
        ...this.toCatalogItem(addon),
        tenantCount,
        liveCount,
        statusCounts: mix,
        estimatedMrr: addon.isCore
          ? 0
          : Math.round(price * mix.active * 100) / 100,
        attachRate:
          workspaceCount > 0
            ? Math.round((liveCount / workspaceCount) * 100)
            : 0,
        workspaceCount,
      };
    });
  }

  private matchesAdminCatalogQuery(
    item: Awaited<
      ReturnType<AddonCatalogService['loadAdminCatalogItems']>
    >[number],
    query: ListPlatformAddonCatalogQuery,
  ) {
    const search = query.search?.trim().toLowerCase();
    if (search) {
      const haystack =
        `${item.name} ${item.slug} ${item.description ?? ''}`.toLowerCase();
      if (!haystack.includes(search)) {
        return false;
      }
    }
    if (query.visibility && item.visibility !== query.visibility) {
      return false;
    }
    const price = Number(item.price) || 0;
    if (query.offer === 'paid' && (item.isCore || price <= 0)) {
      return false;
    }
    if (query.offer === 'core' && !item.isCore) {
      return false;
    }
    if (query.offer === 'free' && (item.isCore || price > 0)) {
      return false;
    }
    const live = item.liveCount;
    const total = item.tenantCount;
    const trials = item.statusCounts.trial;
    if (query.adoption === 'live' && live === 0) {
      return false;
    }
    if (query.adoption === 'trial' && trials === 0) {
      return false;
    }
    if (query.adoption === 'dormant' && !(total > 0 && live === 0)) {
      return false;
    }
    if (query.adoption === 'none' && total > 0) {
      return false;
    }
    return true;
  }

  private sortAdminCatalog(
    items: Awaited<ReturnType<AddonCatalogService['loadAdminCatalogItems']>>,
    sort: ListPlatformAddonCatalogQuery['sort'],
  ) {
    const next = [...items];
    next.sort((a, b) => {
      if (sort === 'name') {
        return a.name.localeCompare(b.name);
      }
      if (sort === 'price') {
        return Number(b.price) - Number(a.price);
      }
      if (sort === 'mrr') {
        return b.estimatedMrr - a.estimatedMrr;
      }
      if (sort === 'gap') {
        return (
          b.workspaceCount - b.liveCount - (a.workspaceCount - a.liveCount)
        );
      }
      return b.liveCount - a.liveCount || b.tenantCount - a.tenantCount;
    });
    return next;
  }

  private toCommercialAddonStatus(row: {
    status: string;
    trialEndsAt: Date | null;
    graceEndsAt: Date | null;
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

  async updatePricing(slug: string, input: UpdateAddonPricingInput) {
    const addon = await this.prisma.addon.findUnique({ where: { slug } });
    if (!addon) {
      throw new NotFoundException(`Addon "${slug}" not found`);
    }

    const metadata = (addon.metadata as Record<string, unknown>) ?? {};
    const price = addon.isCore ? 0 : input.price;

    const updated = await this.prisma.addon.update({
      where: { slug },
      data: {
        price,
        metadata: {
          ...metadata,
          billing: {
            interval: addon.isCore ? 'month' : input.interval,
            trialDays: addon.isCore ? 0 : input.trialDays,
            annualDiscountType: input.annualDiscountType,
            annualDiscount: addon.isCore ? 0 : input.annualDiscount,
          },
        } as Prisma.InputJsonValue,
      },
      include: this.catalogIncludes(),
    });

    return this.toCatalogItem(updated);
  }

  async updateDependencies(slug: string, input: UpdateAddonDependenciesInput) {
    const addon = await this.prisma.addon.findUnique({ where: { slug } });
    if (!addon) {
      throw new NotFoundException(`Addon "${slug}" not found`);
    }

    const dependsOn = [...new Set(input.dependsOn)];

    if (dependsOn.includes(slug)) {
      throw new BadRequestException('An addon cannot depend on itself');
    }

    const targets = await this.prisma.addon.findMany({
      where: { slug: { in: dependsOn } },
      select: { id: true, slug: true },
    });
    const foundSlugs = new Set(targets.map((target) => target.slug));
    const missing = dependsOn.filter((dep) => !foundSlugs.has(dep));
    if (missing.length > 0) {
      throw new BadRequestException(
        `Unknown addon slug(s): ${missing.join(', ')}`,
      );
    }

    // Cycle check: no requested dependency may (transitively) depend on `slug`.
    const edges = await this.prisma.addonDependency.findMany({
      where: { addonId: { not: addon.id } },
      select: { addonId: true, dependsOnId: true },
    });
    const graph = new Map<string, string[]>();
    for (const edge of edges) {
      const list = graph.get(edge.addonId) ?? [];
      list.push(edge.dependsOnId);
      graph.set(edge.addonId, list);
    }
    const visited = new Set<string>();
    const stack = targets.map((target) => target.id);
    while (stack.length > 0) {
      const current = stack.pop() as string;
      if (current === addon.id) {
        throw new BadRequestException(
          'Circular dependency detected: a selected addon already depends on this addon',
        );
      }
      if (visited.has(current)) {
        continue;
      }
      visited.add(current);
      stack.push(...(graph.get(current) ?? []));
    }

    await this.prisma.$transaction([
      this.prisma.addonDependency.deleteMany({ where: { addonId: addon.id } }),
      this.prisma.addonDependency.createMany({
        data: targets.map((target) => ({
          addonId: addon.id,
          dependsOnId: target.id,
        })),
        skipDuplicates: true,
      }),
    ]);

    return this.getCatalogItem(slug);
  }

  async updateDetails(slug: string, input: UpdateAddonDetailsInput) {
    const addon = await this.prisma.addon.findUnique({ where: { slug } });
    if (!addon) {
      throw new NotFoundException(`Addon "${slug}" not found`);
    }

    const updated = await this.prisma.addon.update({
      where: { slug },
      data: {
        ...(input.visibility !== undefined && { visibility: input.visibility }),
        ...(input.name !== undefined && { name: input.name }),
        ...(input.description !== undefined && {
          description: input.description,
        }),
      },
      include: this.catalogIncludes(),
    });

    return this.toCatalogItem(updated);
  }
}
