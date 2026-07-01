import { Injectable, NotFoundException } from '@nestjs/common';
import { getAddonMarketing } from '@saas/constants';
import { AddonEntitlementStatus } from '@saas/constants';
import { PrismaService } from '@saas/database';
import { AddonCatalogItem, TenantAddonSummary } from '@saas/domain-marketplace';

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
      include: { addon: true },
      orderBy: { installedAt: 'desc' },
    });

    return rows.map((row) => this.toTenantAddonSummary(row));
  }

  async getTenantAddon(tenantId: string, addonSlug: string) {
    return this.prisma.tenantAddon.findFirst({
      where: {
        tenantId,
        addon: { slug: addonSlug },
      },
      include: { addon: true },
    });
  }

  async getActiveAddonSlugs(tenantId: string): Promise<string[]> {
    const rows = await this.prisma.tenantAddon.findMany({
      where: {
        tenantId,
        status: {
          in: ['trial', 'active', 'grace', 'readonly'],
        },
      },
      include: { addon: true },
    });

    return rows.map((row) => row.addon.slug);
  }

  isReadableStatus(status: string): boolean {
    return (
      status === AddonEntitlementStatus.Trial ||
      status === AddonEntitlementStatus.Active ||
      status === AddonEntitlementStatus.GracePeriod ||
      status === AddonEntitlementStatus.ReadOnly
    );
  }

  isWritableStatus(status: string): boolean {
    return (
      status === AddonEntitlementStatus.Trial ||
      status === AddonEntitlementStatus.Active ||
      status === AddonEntitlementStatus.GracePeriod
    );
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
  }): TenantAddonSummary {
    return {
      id: row.id,
      addonSlug: row.addon.slug,
      addonName: row.addon.name,
      status: row.status as AddonEntitlementStatus,
      config: (row.config as Record<string, unknown>) ?? {},
      trialEndsAt: row.trialEndsAt?.toISOString() ?? null,
      graceEndsAt: row.graceEndsAt?.toISOString() ?? null,
      installedAt: row.installedAt.toISOString(),
      activatedAt: row.activatedAt?.toISOString() ?? null,
    };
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
    };
  }
}
