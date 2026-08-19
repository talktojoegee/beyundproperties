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
import { ADDON_SLUGS, HR_NAV_OPERATIONS, HrNavItem } from '@saas/constants';
import { HrAttendanceSettingsService } from './application/hr-attendance-settings.service';
import { HrDefaultsService } from './application/hr-defaults.service';

export const HR_PERMISSIONS = {
  READ: 'hr:read',
  CREATE: 'hr:create',
  UPDATE: 'hr:update',
  DELETE: 'hr:delete',
} as const;

@Injectable()
export class HrAddon implements IAddonModule {
  constructor(
    private readonly defaults: HrDefaultsService,
    private readonly attendanceSettings: HrAttendanceSettingsService,
  ) {}

  readonly metadata = {
    id: ADDON_SLUGS.HR,
    slug: ADDON_SLUGS.HR,
    name: 'HR',
    version: '1.0.0',
    description: 'Employee directory and department management',
  };

  registerPermissions(): PermissionDefinition[] {
    return [
      {
        slug: HR_PERMISSIONS.READ,
        name: 'Read HR',
        description: 'View employees and departments',
        module: ADDON_SLUGS.HR,
      },
      {
        slug: HR_PERMISSIONS.CREATE,
        name: 'Create HR Records',
        description: 'Add employees and departments',
        module: ADDON_SLUGS.HR,
      },
      {
        slug: HR_PERMISSIONS.UPDATE,
        name: 'Update HR Records',
        description: 'Edit employees and departments',
        module: ADDON_SLUGS.HR,
      },
      {
        slug: HR_PERMISSIONS.DELETE,
        name: 'Delete HR Records',
        description: 'Remove employees and departments',
        module: ADDON_SLUGS.HR,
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
    const mapNav = (item: HrNavItem): NavigationItem => ({
      id: item.id,
      label: item.label,
      href: item.href,
      permission: HR_PERMISSIONS.READ,
      addonSlug: ADDON_SLUGS.HR,
      children: item.children?.map(mapNav),
    });

    return [
      {
        id: 'hr',
        label: 'HR',
        href: '/hr',
        icon: 'hr',
        permission: HR_PERMISSIONS.READ,
        addonSlug: ADDON_SLUGS.HR,
        children: HR_NAV_OPERATIONS.map(mapNav),
      },
    ];
  }

  registerWidgets(): WidgetDefinition[] {
    return [];
  }

  registerSettings(): SettingsSchema[] {
    return [];
  }

  async onInstall(tenantId: string) {
    await this.defaults.deduplicateEmployees(tenantId);
    await this.defaults.ensureOwnerEmployee(tenantId);
    await this.attendanceSettings.ensureSettings(tenantId);
  }
}

export const hrAddonProvider = {
  provide: ADDON_MODULE,
  useClass: HrAddon,
};
