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
  LOGISTICS_NAV_OPERATIONS,
  type LogisticsNavItem,
} from '@saas/constants';

export const LOGISTICS_PERMISSIONS = {
  VIEW: 'logistics.view',
  CREATE: 'logistics.create',
  UPDATE: 'logistics.update',
  DELETE: 'logistics.delete',
  TRACK: 'logistics.track',
  DISPATCH: 'logistics.dispatch',
  ASSIGN_RIDER: 'logistics.assign_rider',
  MANAGE_RIDERS: 'logistics.manage_riders',
  MANAGE_HUBS: 'logistics.manage_hubs',
  MANAGE_ZONES: 'logistics.manage_zones',
  MANAGE_PRICING: 'logistics.manage_pricing',
  MANAGE_COD: 'logistics.manage_cod',
  MANAGE_RETURNS: 'logistics.manage_returns',
  VIEW_REPORTS: 'logistics.view_reports',
  MANAGE_SETTINGS: 'logistics.manage_settings',
} as const;

@Injectable()
export class LogisticsAddon implements IAddonModule {
  readonly metadata = {
    id: ADDON_SLUGS.LOGISTICS,
    slug: ADDON_SLUGS.LOGISTICS,
    name: 'Logistics & Parcel Management',
    version: '1.0.0',
    description:
      'Courier operations — shipments, tracking, riders, hubs, COD, and dispatch',
  };

  registerPermissions(): PermissionDefinition[] {
    return [
      {
        slug: LOGISTICS_PERMISSIONS.VIEW,
        name: 'View logistics',
        description: 'View shipments, dashboards, and tracking history',
        module: ADDON_SLUGS.LOGISTICS,
      },
      {
        slug: LOGISTICS_PERMISSIONS.CREATE,
        name: 'Create shipments',
        description: 'Create new logistics shipments',
        module: ADDON_SLUGS.LOGISTICS,
      },
      {
        slug: LOGISTICS_PERMISSIONS.UPDATE,
        name: 'Update shipments',
        description: 'Edit shipment details and status transitions',
        module: ADDON_SLUGS.LOGISTICS,
      },
      {
        slug: LOGISTICS_PERMISSIONS.DELETE,
        name: 'Delete shipments',
        description: 'Cancel or remove draft shipments',
        module: ADDON_SLUGS.LOGISTICS,
      },
      {
        slug: LOGISTICS_PERMISSIONS.TRACK,
        name: 'Track shipments',
        description: 'View detailed tracking timelines',
        module: ADDON_SLUGS.LOGISTICS,
      },
      {
        slug: LOGISTICS_PERMISSIONS.DISPATCH,
        name: 'Dispatch shipments',
        description: 'Manage dispatch and delivery runs',
        module: ADDON_SLUGS.LOGISTICS,
      },
      {
        slug: LOGISTICS_PERMISSIONS.ASSIGN_RIDER,
        name: 'Assign riders',
        description: 'Assign or reassign riders to shipments',
        module: ADDON_SLUGS.LOGISTICS,
      },
      {
        slug: LOGISTICS_PERMISSIONS.MANAGE_RIDERS,
        name: 'Manage riders',
        description: 'Create and manage rider profiles',
        module: ADDON_SLUGS.LOGISTICS,
      },
      {
        slug: LOGISTICS_PERMISSIONS.MANAGE_HUBS,
        name: 'Manage hubs',
        description: 'Create and manage logistics hubs/branches',
        module: ADDON_SLUGS.LOGISTICS,
      },
      {
        slug: LOGISTICS_PERMISSIONS.MANAGE_ZONES,
        name: 'Manage zones',
        description: 'Create and manage delivery zones',
        module: ADDON_SLUGS.LOGISTICS,
      },
      {
        slug: LOGISTICS_PERMISSIONS.MANAGE_PRICING,
        name: 'Manage pricing',
        description: 'Configure delivery pricing rules',
        module: ADDON_SLUGS.LOGISTICS,
      },
      {
        slug: LOGISTICS_PERMISSIONS.MANAGE_COD,
        name: 'Manage COD',
        description: 'Collect and reconcile cash on delivery',
        module: ADDON_SLUGS.LOGISTICS,
      },
      {
        slug: LOGISTICS_PERMISSIONS.MANAGE_RETURNS,
        name: 'Manage returns',
        description: 'Process return-to-sender workflows',
        module: ADDON_SLUGS.LOGISTICS,
      },
      {
        slug: LOGISTICS_PERMISSIONS.VIEW_REPORTS,
        name: 'View logistics reports',
        description: 'Access operational and financial logistics reports',
        module: ADDON_SLUGS.LOGISTICS,
      },
      {
        slug: LOGISTICS_PERMISSIONS.MANAGE_SETTINGS,
        name: 'Manage logistics settings',
        description: 'Configure logistics addon settings',
        module: ADDON_SLUGS.LOGISTICS,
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
    const mapNav = (item: LogisticsNavItem): NavigationItem => ({
      id: item.id,
      label: item.label,
      href: item.href,
      permission: LOGISTICS_PERMISSIONS.VIEW,
      addonSlug: ADDON_SLUGS.LOGISTICS,
      children: item.children?.map(mapNav),
    });

    return [
      {
        id: ADDON_SLUGS.LOGISTICS,
        label: 'Logistics',
        href: '/logistics',
        icon: 'truck',
        permission: LOGISTICS_PERMISSIONS.VIEW,
        addonSlug: ADDON_SLUGS.LOGISTICS,
        children: LOGISTICS_NAV_OPERATIONS.map(mapNav),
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

export const logisticsAddonProvider = {
  provide: ADDON_MODULE,
  useClass: LogisticsAddon,
};
