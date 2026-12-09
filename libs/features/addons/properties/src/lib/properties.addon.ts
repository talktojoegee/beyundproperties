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
import { ADDON_SLUGS, PERMISSIONS } from '@saas/constants';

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
      'Portfolio management for buildings, units, and property records',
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

  /**
   * Navigation is owned by Property Settings (core section shell) and enriched
   * on the frontend from PROPERTIES_NAV_OPERATIONS with per-item addon slugs.
   */
  registerNavigation(): NavigationItem[] {
    return [];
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

export const propertiesAddonProvider = {
  provide: ADDON_MODULE,
  useClass: PropertiesAddon,
};
