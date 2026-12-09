import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import {
  CORE_ADDON_SLUGS,
  ANALYTICS_EVENTS,
  isCoreAddonSlug,
  parseAddonBillingConfig,
} from '@saas/constants';
import { Prisma, PrismaService } from '@saas/database';
import { PostHogService } from '@saas/analytics';
import { InstallAddonInput } from '@saas/validation';
import { InAppNotificationService } from '@saas/notifications/in-app';
import { RoleService } from '@saas/permissions';
import { AddonCatalogService } from './addon-catalog.service';
import { AddonPeriodHistoryService } from './addon-period-history.service';
import { AddonRegistryService } from './addon-registry.service';

/** Empty: every premium addon gets a trial (days come from seed metadata). */
const PAY_FIRST_ADDON_SLUGS = new Set<string>();

@Injectable()
export class AddonLifecycleService {
  private readonly logger = new Logger(AddonLifecycleService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly catalog: AddonCatalogService,
    private readonly registry: AddonRegistryService,
    private readonly roleService: RoleService,
    private readonly periods: AddonPeriodHistoryService,
    private readonly analytics: PostHogService,
    private readonly notifications: InAppNotificationService,
  ) {}

  async install(tenantId: string, slug: string, input: InstallAddonInput = {}) {
    const addon = await this.catalog.findBySlug(slug);
    if (!addon) {
      throw new NotFoundException(`Addon "${slug}" not found in catalog`);
    }

    const existing = await this.catalog.getTenantAddon(tenantId, slug);
    if (existing) {
      throw new ConflictException(`Addon "${slug}" is already installed`);
    }

    await this.installMissingDependencies(tenantId, addon.dependencies, {
      slug: addon.slug,
      name: addon.name,
    });

    const tenantAddon = await this.createTrialInstallation(
      tenantId,
      addon,
      input.config ?? {},
    );

    this.analytics.capture({
      distinctId: `tenant:${tenantId}`,
      event: ANALYTICS_EVENTS.ADDON_INSTALLED,
      tenantId,
      properties: {
        addon_slug: slug,
        addon_name: addon.name,
      },
    });

    void this.notifications.notifyTenantMembers(tenantId, {
      category: 'marketplace',
      type: 'addon.installed',
      title: `${addon.name} installed`,
      body: `${addon.name} is now available in your workspace.`,
      href: '/dashboard',
      addonSlug: slug,
    });

    return this.catalog.toTenantAddonSummary(tenantAddon);
  }

  async startTrial(tenantId: string, slug: string) {
    const addon = await this.catalog.findBySlug(slug);
    if (!addon) {
      throw new NotFoundException(`Addon "${slug}" not found in catalog`);
    }

    if (isCoreAddonSlug(slug)) {
      return this.install(tenantId, slug);
    }

    const billing = parseAddonBillingConfig(
      (addon.metadata as Record<string, unknown>) ?? {},
    );
    if (
      PAY_FIRST_ADDON_SLUGS.has(slug) ||
      (Number(addon.price) > 0 && billing.trialDays <= 0)
    ) {
      throw new BadRequestException(
        `Addon "${slug}" does not offer a free trial. Subscribe to continue.`,
      );
    }

    return this.install(tenantId, slug);
  }

  async syncActiveAddonPermissions(tenantId: string): Promise<void> {
    const installed = await this.catalog.listTenantAddons(tenantId);

    for (const tenantAddon of installed) {
      if (
        !this.catalog.isReadableStatus(
          tenantAddon.status,
          tenantAddon.trialEndsAt,
          tenantAddon.graceEndsAt,
        )
      ) {
        continue;
      }

      try {
        await this.grantEntitlementsForAddon(
          tenantId,
          tenantAddon.addonSlug,
          tenantAddon.addonName,
        );
      } catch (error) {
        this.logger.warn(
          `Failed to sync permissions for addon "${tenantAddon.addonSlug}" on tenant ${tenantId}`,
          error instanceof Error ? error.stack : undefined,
        );
      }
    }
  }

  /** Installs and activates every bundled module for a tenant if missing. */
  async ensureCoreAddonsForTenant(tenantId: string): Promise<void> {
    for (const slug of CORE_ADDON_SLUGS) {
      const existing = await this.catalog.getTenantAddon(tenantId, slug);

      if (
        existing &&
        this.catalog.isReadableStatus(
          existing.status,
          existing.trialEndsAt,
          existing.graceEndsAt,
        )
      ) {
        continue;
      }

      if (existing) {
        await this.activate(tenantId, slug, { skipBillingCheck: true });
        continue;
      }

      const addon = await this.catalog.findBySlug(slug);
      if (!addon) {
        continue;
      }

      await this.installMissingDependencies(tenantId, addon.dependencies, {
        slug: addon.slug,
        name: addon.name,
      });
      await this.createTrialInstallation(tenantId, addon);
    }

    for (const slug of CORE_ADDON_SLUGS) {
      const installed = await this.catalog.getTenantAddon(tenantId, slug);
      if (
        !installed ||
        !this.catalog.isReadableStatus(
          installed.status,
          installed.trialEndsAt,
          installed.graceEndsAt,
        )
      ) {
        continue;
      }

      const addonModule = this.registry.getBySlug(slug);
      if (addonModule?.onInstall) {
        await addonModule.onInstall(tenantId);
      }
    }
  }

  async activate(
    tenantId: string,
    slug: string,
    options?: { skipBillingCheck?: boolean },
  ) {
    if (!options?.skipBillingCheck) {
      await this.requireSubscriptionIfPaid(tenantId, slug);
    }
    const catalogAddon = await this.catalog.findBySlug(slug);
    if (catalogAddon && !isCoreAddonSlug(slug)) {
      await this.assertPaidDependenciesReadable(tenantId, catalogAddon);
    }
    const tenantAddon = await this.requireTenantAddon(tenantId, slug);
    const paidPeriodEnd = tenantAddon.subscription?.currentPeriodEnd ?? null;

    const updated = await this.prisma.tenantAddon.update({
      where: { id: tenantAddon.id },
      data: {
        status: 'active',
        activatedAt: new Date(),
        deactivatedAt: null,
        trialEndsAt: paidPeriodEnd ? null : tenantAddon.trialEndsAt,
        graceEndsAt: null,
      },
      include: { addon: true, subscription: true },
    });

    const addonModule = this.registry.getBySlug(slug);
    if (addonModule?.onActivate) {
      await addonModule.onActivate(tenantId);
    }

    await this.grantEntitlementsForAddon(tenantId, slug, updated.addon.name);
    await this.syncActiveAddonPermissions(tenantId);

    this.analytics.capture({
      distinctId: `tenant:${tenantId}`,
      event: ANALYTICS_EVENTS.ADDON_ACTIVATED,
      tenantId,
      properties: {
        addon_slug: slug,
        addon_name: updated.addon.name,
      },
    });

    void this.notifications.notifyTenantMembers(tenantId, {
      category: 'marketplace',
      type: 'addon.activated',
      title: `${updated.addon.name} is active`,
      body: `You can start using ${updated.addon.name} from your dashboard.`,
      href: '/dashboard',
      addonSlug: slug,
    });

    return this.catalog.toTenantAddonSummary(updated);
  }

  async enterGracePeriod(tenantId: string, slug: string, graceDays: number) {
    const tenantAddon = await this.requireTenantAddon(tenantId, slug);
    const graceEndsAt = new Date();
    graceEndsAt.setDate(graceEndsAt.getDate() + graceDays);

    const updated = await this.prisma.tenantAddon.update({
      where: { id: tenantAddon.id },
      data: {
        status: 'grace',
        graceEndsAt,
      },
      include: { addon: true },
    });

    return this.catalog.toTenantAddonSummary(updated);
  }

  async markCancelled(tenantId: string, slug: string) {
    const tenantAddon = await this.requireTenantAddon(tenantId, slug);

    const updated = await this.prisma.tenantAddon.update({
      where: { id: tenantAddon.id },
      data: {
        status: 'cancelled',
        deactivatedAt: new Date(),
      },
      include: { addon: true },
    });

    const addonModule = this.registry.getBySlug(slug);
    if (addonModule?.onDeactivate) {
      await addonModule.onDeactivate(tenantId);
    }

    return this.catalog.toTenantAddonSummary(updated);
  }

  async deactivate(tenantId: string, slug: string) {
    if (CORE_ADDON_SLUGS.includes(slug as (typeof CORE_ADDON_SLUGS)[number])) {
      throw new BadRequestException(
        `Core module "${slug}" cannot be deactivated.`,
      );
    }

    const tenantAddon = await this.requireTenantAddon(tenantId, slug);

    const updated = await this.prisma.tenantAddon.update({
      where: { id: tenantAddon.id },
      data: {
        status: 'suspended',
        deactivatedAt: new Date(),
      },
      include: { addon: true },
    });

    const addonModule = this.registry.getBySlug(slug);
    if (addonModule?.onDeactivate) {
      await addonModule.onDeactivate(tenantId);
    }

    await this.roleService.revokeAddonAccessFromTenant(tenantId, slug);

    this.analytics.capture({
      distinctId: `tenant:${tenantId}`,
      event: ANALYTICS_EVENTS.ADDON_DEACTIVATED,
      tenantId,
      properties: {
        addon_slug: slug,
        addon_name: updated.addon.name,
      },
    });

    return this.catalog.toTenantAddonSummary(updated);
  }

  async uninstall(tenantId: string, slug: string) {
    if (isCoreAddonSlug(slug)) {
      throw new BadRequestException(
        `Core module "${slug}" cannot be uninstalled.`,
      );
    }

    const tenantAddon = await this.requireTenantAddon(tenantId, slug);
    await this.assertNoDependents(tenantId, tenantAddon.addonId);

    const addonModule = this.registry.getBySlug(slug);
    if (addonModule?.onDeactivate) {
      await addonModule.onDeactivate(tenantId);
    }
    if (addonModule?.onUninstall) {
      await addonModule.onUninstall(tenantId);
    }

    await this.roleService.revokeAddonAccessFromTenant(tenantId, slug);

    await this.prisma.tenantAddon.delete({ where: { id: tenantAddon.id } });
    return { message: `Addon "${slug}" uninstalled` };
  }

  private async createTrialInstallation(
    tenantId: string,
    addon: NonNullable<Awaited<ReturnType<AddonCatalogService['findBySlug']>>>,
    config: Record<string, unknown> = {},
  ) {
    const billing = parseAddonBillingConfig(
      (addon.metadata as Record<string, unknown>) ?? {},
    );
    const isFree = Number(addon.price) <= 0;
    const isBundled = addon.isCore || isCoreAddonSlug(addon.slug);
    const catalogTrialDays = isBundled || isFree ? 0 : billing.trialDays;
    const trialDays = PAY_FIRST_ADDON_SLUGS.has(addon.slug)
      ? 0
      : catalogTrialDays;
    const requiresPaymentBeforeAccess = !isBundled && !isFree && trialDays <= 0;
    const trialEndsAt = new Date();
    trialEndsAt.setDate(trialEndsAt.getDate() + trialDays);

    const tenantAddon = await this.prisma.tenantAddon.create({
      data: {
        tenantId,
        addonId: addon.id,
        status: isBundled
          ? 'active'
          : isFree
            ? 'suspended'
            : requiresPaymentBeforeAccess
              ? 'suspended'
              : 'trial',
        config: config as Prisma.InputJsonValue,
        trialEndsAt:
          isBundled || isFree || requiresPaymentBeforeAccess
            ? null
            : trialEndsAt,
        activatedAt:
          isBundled || (!isFree && !requiresPaymentBeforeAccess)
            ? new Date()
            : null,
      },
      include: { addon: true },
    });

    const addonModule = this.registry.getBySlug(addon.slug);
    if (addonModule?.onInstall) {
      await addonModule.onInstall(tenantId);
    }

    if (isBundled) {
      await this.grantEntitlementsForAddon(tenantId, addon.slug, addon.name);
    } else if (!requiresPaymentBeforeAccess && !isFree) {
      await this.grantEntitlementsForAddon(tenantId, addon.slug, addon.name);
    }

    if (isBundled && addonModule?.onActivate) {
      await addonModule.onActivate(tenantId);
    }

    await this.periods.record({
      tenantId,
      tenantAddonId: tenantAddon.id,
      source: isBundled
        ? 'checkout'
        : isFree
          ? 'checkout'
          : requiresPaymentBeforeAccess
            ? 'checkout'
            : 'trial',
      startsAt: tenantAddon.activatedAt ?? tenantAddon.installedAt,
      endsAt: tenantAddon.trialEndsAt,
      note: isBundled
        ? 'Bundled workspace module activated'
        : isFree
          ? 'Installed — activate from marketplace'
          : requiresPaymentBeforeAccess
            ? 'Installed pending payment'
            : 'Trial started',
    });

    return tenantAddon;
  }

  private isPaidCatalogAddon(addon: {
    price: { toString(): string } | number | string;
    isCore?: boolean;
  }): boolean {
    return !addon.isCore && Number(addon.price) > 0;
  }

  private paidDependencyRequirementMessage(
    addonName: string,
    dependencyName: string,
    state: 'missing' | 'inactive',
  ): string {
    if (state === 'missing') {
      return `${addonName} requires ${dependencyName}. Install and activate or subscribe to ${dependencyName} in the marketplace before using ${addonName}.`;
    }
    return `${addonName} requires ${dependencyName}. Activate or subscribe to ${dependencyName} before using ${addonName}.`;
  }

  /**
   * Paid parent addons are never auto-installed/activated. Free/core parents
   * still resolve automatically (WordPress-style required free plugins).
   */
  private async installMissingDependencies(
    tenantId: string,
    dependencies: Array<{ dependsOn: { slug: string } }>,
    forAddon: { slug: string; name: string },
  ): Promise<void> {
    for (const dependency of dependencies) {
      const depSlug = dependency.dependsOn.slug;
      const existing = await this.catalog.getTenantAddon(tenantId, depSlug);
      const depAddon = await this.catalog.findBySlug(depSlug);
      if (!depAddon) {
        throw new NotFoundException(
          `Dependency "${depSlug}" not found in catalog`,
        );
      }

      const depReadable = Boolean(
        existing &&
          this.catalog.isReadableStatus(
            existing.status,
            existing.trialEndsAt,
            existing.graceEndsAt,
          ),
      );

      if (depReadable) {
        continue;
      }

      if (this.isPaidCatalogAddon(depAddon)) {
        throw new BadRequestException(
          this.paidDependencyRequirementMessage(
            forAddon.name,
            depAddon.name,
            existing ? 'inactive' : 'missing',
          ),
        );
      }

      if (existing) {
        // Free/core dependency installed but inactive — bring it online.
        await this.activate(tenantId, depSlug, { skipBillingCheck: true });
        continue;
      }

      await this.installMissingDependencies(
        tenantId,
        depAddon.dependencies,
        forAddon,
      );
      await this.createTrialInstallation(tenantId, depAddon);

      const installed = await this.catalog.getTenantAddon(tenantId, depSlug);
      if (
        installed &&
        !this.catalog.isReadableStatus(
          installed.status,
          installed.trialEndsAt,
          installed.graceEndsAt,
        )
      ) {
        await this.activate(tenantId, depSlug, { skipBillingCheck: true });
      }
    }
  }

  private async assertPaidDependenciesReadable(
    tenantId: string,
    addon: NonNullable<Awaited<ReturnType<AddonCatalogService['findBySlug']>>>,
  ): Promise<void> {
    for (const dependency of addon.dependencies) {
      const depSlug = dependency.dependsOn.slug;
      const depAddon = await this.catalog.findBySlug(depSlug);
      if (!depAddon || !this.isPaidCatalogAddon(depAddon)) {
        continue;
      }

      const existing = await this.catalog.getTenantAddon(tenantId, depSlug);
      const readable = Boolean(
        existing &&
          this.catalog.isReadableStatus(
            existing.status,
            existing.trialEndsAt,
            existing.graceEndsAt,
          ),
      );

      if (!readable) {
        throw new BadRequestException(
          this.paidDependencyRequirementMessage(
            addon.name,
            depAddon.name,
            existing ? 'inactive' : 'missing',
          ),
        );
      }
    }
  }

  private async grantEntitlementsForAddon(
    tenantId: string,
    slug: string,
    addonName: string,
  ): Promise<void> {
    const addonModule = this.registry.getBySlug(slug);
    const permissionSlugs = addonModule
      ? addonModule.registerPermissions().map((permission) => permission.slug)
      : await this.roleService.ensureCatalogAddonPermissions(slug, addonName);

    await this.roleService.grantAddonAccessToTenant(
      tenantId,
      slug,
      permissionSlugs,
    );
  }

  private async requireSubscriptionIfPaid(
    tenantId: string,
    slug: string,
  ): Promise<void> {
    if (isCoreAddonSlug(slug)) {
      return;
    }

    const addon = await this.prisma.addon.findUnique({ where: { slug } });
    if (!addon || Number(addon.price) <= 0) {
      return;
    }

    const subscription = await this.prisma.addonSubscription.findFirst({
      where: {
        tenantId,
        tenantAddon: { addon: { slug } },
        status: { in: ['active', 'trialing'] },
      },
    });

    if (subscription) {
      return;
    }

    // Trial installs do not create an AddonSubscription row. Allow reactivation
    // while the tenant addon trial window is still open.
    const tenantAddon = await this.prisma.tenantAddon.findFirst({
      where: {
        tenantId,
        addon: { slug },
      },
      select: {
        trialEndsAt: true,
        status: true,
      },
    });

    const trialStillValid =
      tenantAddon?.trialEndsAt != null &&
      tenantAddon.trialEndsAt.getTime() > Date.now();

    if (trialStillValid) {
      return;
    }

    const billing = parseAddonBillingConfig(
      (addon.metadata as Record<string, unknown>) ?? {},
    );
    const payFirst = PAY_FIRST_ADDON_SLUGS.has(slug) || billing.trialDays <= 0;

    throw new HttpException(
      payFirst
        ? `${addon.name} does not include a free trial. Subscribe to activate it.`
        : `Your trial for ${addon.name} has ended. Subscribe to reactivate it.`,
      HttpStatus.PAYMENT_REQUIRED,
    );
  }

  private async requireTenantAddon(tenantId: string, slug: string) {
    const tenantAddon = await this.catalog.getTenantAddon(tenantId, slug);
    if (!tenantAddon) {
      throw new NotFoundException(`Addon "${slug}" is not installed`);
    }
    return tenantAddon;
  }

  private async assertNoDependents(
    tenantId: string,
    addonId: string,
  ): Promise<void> {
    const dependents = await this.prisma.addonDependency.findMany({
      where: { dependsOnId: addonId },
      include: { addon: true },
    });

    for (const dependent of dependents) {
      const installed = await this.catalog.getTenantAddon(
        tenantId,
        dependent.addon.slug,
      );
      if (
        installed &&
        this.catalog.isReadableStatus(
          installed.status,
          installed.trialEndsAt,
          installed.graceEndsAt,
        )
      ) {
        throw new BadRequestException(
          `Cannot uninstall: "${dependent.addon.slug}" depends on this addon`,
        );
      }
    }
  }
}
