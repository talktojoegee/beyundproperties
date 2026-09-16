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
import { ADDON_SLUGS } from '@saas/constants';

export const REPORTS_PERMISSIONS = {
  READ: 'reports:read',
  MANAGE: 'reports:manage',
} as const;

@Injectable()
export class ReportsAddon implements IAddonModule {
  readonly metadata = {
    id: ADDON_SLUGS.REPORTS,
    slug: ADDON_SLUGS.REPORTS,
    name: 'Reports',
    version: '1.0.0',
    description:
      'Free reporting hub with KPIs drawn from your active workspace addons',
  };

  registerPermissions(): PermissionDefinition[] {
    return [
      {
        slug: REPORTS_PERMISSIONS.READ,
        name: 'Read reports',
        description: 'View cross-addon reporting dashboards',
        module: ADDON_SLUGS.REPORTS,
      },
      {
        slug: REPORTS_PERMISSIONS.MANAGE,
        name: 'Manage reports',
        description: 'Configure report preferences',
        module: ADDON_SLUGS.REPORTS,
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
        id: ADDON_SLUGS.REPORTS,
        label: 'Reports',
        href: '/reports',
        icon: 'dashboard',
        permission: REPORTS_PERMISSIONS.READ,
        addonSlug: ADDON_SLUGS.REPORTS,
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

export const reportsAddonProvider = {
  provide: ADDON_MODULE,
  useClass: ReportsAddon,
};
