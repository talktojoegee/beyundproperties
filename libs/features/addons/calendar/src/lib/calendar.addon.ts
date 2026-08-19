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

export const CALENDAR_PERMISSIONS = {
  READ: 'calendar:read',
  MANAGE: 'calendar:manage',
} as const;

@Injectable()
export class CalendarAddon implements IAddonModule {
  readonly metadata = {
    id: ADDON_SLUGS.CALENDAR,
    slug: ADDON_SLUGS.CALENDAR,
    name: 'Calendar',
    version: '1.0.0',
    description: 'Shared calendars, events, and reminders for your team',
  };

  registerPermissions(): PermissionDefinition[] {
    return [
      {
        slug: CALENDAR_PERMISSIONS.READ,
        name: 'Read calendar',
        description: 'View calendar events and reminders',
        module: ADDON_SLUGS.CALENDAR,
      },
      {
        slug: CALENDAR_PERMISSIONS.MANAGE,
        name: 'Manage calendar',
        description: 'Create, update, and delete calendar entries',
        module: ADDON_SLUGS.CALENDAR,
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
        id: ADDON_SLUGS.CALENDAR,
        label: 'Calendar',
        href: '/calendar',
        icon: 'calendar',
        permission: CALENDAR_PERMISSIONS.READ,
        addonSlug: ADDON_SLUGS.CALENDAR,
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

export const calendarAddonProvider = {
  provide: ADDON_MODULE,
  useClass: CalendarAddon,
};
