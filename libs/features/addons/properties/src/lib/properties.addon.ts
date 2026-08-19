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
  PROPERTIES_NAV_OPERATIONS,
} from '@saas/constants';

export const PROPERTIES_PERMISSIONS = {
  READ: PERMISSIONS.PROPERTY_READ,
  CREATE: PERMISSIONS.PROPERTY_CREATE,
  UPDATE: PERMISSIONS.PROPERTY_UPDATE,
  DELETE: PERMISSIONS.PROPERTY_DELETE,
} as const;

@Injectable()
export class PropertiesAddon implements IAddonModule {
  readonly metadata = {
    id: ADDON_SLUGS.PROPERTIES,
    slug: ADDON_SLUGS.PROPERTIES,
    name: 'Properties',
    version: '1.0.0',
    description:
      'Portfolio management for buildings, units, owners, and property settings',
  };

  registerPermissions(): PermissionDefinition[] {
    return [
      {
        slug: PROPERTIES_PERMISSIONS.READ,
        name: 'Read properties',
        description: 'View properties, buildings, units, and owners',
        module: ADDON_SLUGS.PROPERTIES,
      },
      {
        slug: PROPERTIES_PERMISSIONS.CREATE,
        name: 'Create properties',
        description: 'Create properties, buildings, units, and owners',
        module: ADDON_SLUGS.PROPERTIES,
      },
      {
        slug: PROPERTIES_PERMISSIONS.UPDATE,
        name: 'Update properties',
        description: 'Update property records, units, and status options',
        module: ADDON_SLUGS.PROPERTIES,
      },
      {
        slug: PROPERTIES_PERMISSIONS.DELETE,
        name: 'Delete properties',
        description: 'Delete properties, units, and related records',
        module: ADDON_SLUGS.PROPERTIES,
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
    const mapNav = (
      item: (typeof PROPERTIES_NAV_OPERATIONS)[number],
    ): NavigationItem => ({
      id: item.id,
      label: item.label,
      href: item.href,
      permission: PROPERTIES_PERMISSIONS.READ,
      addonSlug: ADDON_SLUGS.PROPERTIES,
      children: item.children?.map(mapNav),
    });

    return [
      {
        id: ADDON_SLUGS.PROPERTIES,
        label: 'Properties',
        href: '/properties',
        icon: 'building',
        permission: PROPERTIES_PERMISSIONS.READ,
        addonSlug: ADDON_SLUGS.PROPERTIES,
        children: PROPERTIES_NAV_OPERATIONS.map(mapNav),
      },
    ];
  }

  registerWidgets(): WidgetDefinition[] {
    return [];
  }

  registerSettings(): SettingsSchema[] {
    return [];
  }

  async onInstall(_tenantId: string) {}

  async onActivate(_tenantId: string) {}
}

export const propertiesAddonProvider = {
  provide: ADDON_MODULE,
  useClass: PropertiesAddon,
};
