import { Injectable } from '@nestjs/common';
import {
  ADDON_MODULE,
  CronJobDefinition,
  EventHandlerRegistration,
  IAddonModule,
  NavigationItem,
  PermissionDefinition,
  SettingsSchema,
  WidgetDefinition,
} from '@saas/backend-core';
import {
  ADDON_SLUGS,
  PERMISSIONS,
  PROPERTIES_SECTION_NAV_ID,
} from '@saas/constants';

/**
 * Core shell for the Properties sidebar section. Always active so Property
 * Settings (and any other readable nested property addons) can appear even
 * before the premium Properties portfolio module is installed.
 */
@Injectable()
export class PropertySettingsAddon implements IAddonModule {
  readonly metadata = {
    id: ADDON_SLUGS.PROPERTY_SETTINGS,
    slug: ADDON_SLUGS.PROPERTY_SETTINGS,
    name: 'Property Settings',
    version: '1.0.0',
    description:
      'Property statuses, lookup options, and workspace property configuration',
  };

  registerPermissions(): PermissionDefinition[] {
    return [
      {
        slug: PERMISSIONS.PROPERTY_READ,
        name: 'Read properties',
        description: 'View property settings and portfolio records',
        module: ADDON_SLUGS.PROPERTY_SETTINGS,
      },
      {
        slug: PERMISSIONS.PROPERTY_UPDATE,
        name: 'Update property settings',
        description: 'Update property statuses and lookup options',
        module: ADDON_SLUGS.PROPERTY_SETTINGS,
      },
    ];
  }

  registerEventHandlers(): EventHandlerRegistration[] {
    return [];
  }

  registerCronJobs(): CronJobDefinition[] {
    return [];
  }

  registerNavigation(): NavigationItem[] {
    return [
      {
        id: PROPERTIES_SECTION_NAV_ID,
        label: 'Properties',
        href: '/properties/settings',
        icon: 'building',
        permission: PERMISSIONS.PROPERTY_READ,
        addonSlug: ADDON_SLUGS.PROPERTY_SETTINGS,
        children: [
          {
            id: 'properties-settings',
            label: 'Property Settings',
            href: '/properties/settings',
            permission: PERMISSIONS.PROPERTY_READ,
            addonSlug: ADDON_SLUGS.PROPERTY_SETTINGS,
          },
        ],
      },
    ];
  }

  registerWidgets(): WidgetDefinition[] {
    return [];
  }

  registerSettings(): SettingsSchema[] {
    return [];
  }

  async onInstall(_tenantId: string) {
    return undefined;
  }

  async onActivate(_tenantId: string) {
    return undefined;
  }
}

export const propertySettingsAddonProvider = {
  provide: ADDON_MODULE,
  useClass: PropertySettingsAddon,
};
