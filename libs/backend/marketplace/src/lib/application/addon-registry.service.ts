import { Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import {
  ADDON_MODULE,
  IAddonModule,
  NavigationItem,
  WidgetDefinition,
} from '@saas/backend-core';
import { PrismaService, Prisma, seedAddonCatalog } from '@saas/database';
import { HR_NESTED_ADDON_SLUGS, PROPERTIES_NESTED_ADDON_SLUGS, PROJECTS_NESTED_ADDON_SLUGS, SUPPRESSED_ADDON_NAV_SLUGS } from '@saas/constants';
import {
  AddonCatalogItem,
  AddonRegistrySnapshot,
} from '@saas/domain-marketplace';
import { buildCatalogNavItem } from './addon-catalog-navigation';

@Injectable()
export class AddonRegistryService implements OnModuleInit {
  private readonly addons = new Map<string, IAddonModule>();

  constructor(
    private readonly moduleRef: ModuleRef,
    private readonly prisma: PrismaService,
  ) {}

  async onModuleInit(): Promise<void> {
    const providers = (this.moduleRef.get(ADDON_MODULE, {
      each: true,
    }) ?? []) as IAddonModule[];

    for (const addon of providers) {
      this.addons.set(addon.metadata.slug, addon);
      await this.syncAddonPermissions(addon);
      await this.syncCatalogEntry(addon);
    }

    await this.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      await seedAddonCatalog(tx);
    });
  }

  getAll(): IAddonModule[] {
    return [...this.addons.values()];
  }

  getBySlug(slug: string): IAddonModule | undefined {
    return this.addons.get(slug);
  }

  getOrThrow(slug: string): IAddonModule {
    const addon = this.getBySlug(slug);
    if (!addon) {
      throw new NotFoundException(`Addon "${slug}" is not registered`);
    }
    return addon;
  }

  buildRegistrySnapshot(
    activeSlugs: Set<string>,
    catalogBySlug: Map<
      string,
      Pick<AddonCatalogItem, 'slug' | 'name'>
    > = new Map(),
  ): AddonRegistrySnapshot {
    const navigation: NavigationItem[] = [];
    const widgets: WidgetDefinition[] = [];
    const coveredSlugs = new Set<string>();

    for (const addon of this.addons.values()) {
      if (!activeSlugs.has(addon.metadata.slug)) {
        continue;
      }

      const navItems = addon.registerNavigation();
      if (navItems.length > 0) {
        coveredSlugs.add(addon.metadata.slug);
        navigation.push(...navItems);
      }

      widgets.push(...addon.registerWidgets());
    }

    for (const slug of activeSlugs) {
      if (coveredSlugs.has(slug)) {
        continue;
      }

      if (
        HR_NESTED_ADDON_SLUGS.includes(
          slug as (typeof HR_NESTED_ADDON_SLUGS)[number],
        ) ||
        PROPERTIES_NESTED_ADDON_SLUGS.includes(
          slug as (typeof PROPERTIES_NESTED_ADDON_SLUGS)[number],
        ) ||
        PROJECTS_NESTED_ADDON_SLUGS.includes(
          slug as (typeof PROJECTS_NESTED_ADDON_SLUGS)[number],
        ) ||
        SUPPRESSED_ADDON_NAV_SLUGS.includes(
          slug as (typeof SUPPRESSED_ADDON_NAV_SLUGS)[number],
        )
      ) {
        continue;
      }

      const catalogItem = catalogBySlug.get(slug);
      if (!catalogItem) {
        continue;
      }

      navigation.push(buildCatalogNavItem(catalogItem.slug, catalogItem.name));
    }

    navigation.sort((left, right) => left.label.localeCompare(right.label));

    return { navigation, widgets };
  }

  private async syncAddonPermissions(addon: IAddonModule): Promise<void> {
    for (const permission of addon.registerPermissions()) {
      await this.prisma.permission.upsert({
        where: { slug: permission.slug },
        create: permission,
        update: {
          name: permission.name,
          description: permission.description,
          module: permission.module,
        },
      });
    }
  }

  private async syncCatalogEntry(addon: IAddonModule): Promise<void> {
    await this.prisma.addon.upsert({
      where: { slug: addon.metadata.slug },
      create: {
        slug: addon.metadata.slug,
        name: addon.metadata.name,
        version: addon.metadata.version,
        description: addon.metadata.description,
      },
      update: {
        name: addon.metadata.name,
        version: addon.metadata.version,
        description: addon.metadata.description,
      },
    });
  }
}
