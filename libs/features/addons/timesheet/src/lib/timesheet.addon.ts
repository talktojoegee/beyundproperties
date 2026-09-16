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
import { TimesheetDefaultsService } from './application/timesheet-defaults.service';

export const TIMESHEET_PERMISSIONS = {
  READ: 'timesheet:read',
  WRITE: 'timesheet:write',
  MANAGE: 'timesheet:manage',
} as const;

@Injectable()
export class TimesheetAddon implements IAddonModule {
  constructor(private readonly defaults: TimesheetDefaultsService) {}

  readonly metadata = {
    id: ADDON_SLUGS.TIMESHEET,
    slug: ADDON_SLUGS.TIMESHEET,
    name: 'Timesheet',
    version: '1.0.0',
    description:
      'Clock in/out, weekly timesheets, overtime, and manager approvals',
  };

  registerPermissions(): PermissionDefinition[] {
    return [
      {
        slug: TIMESHEET_PERMISSIONS.READ,
        name: 'Read timesheet',
        description: 'View timesheets, clock status, and reports',
        module: ADDON_SLUGS.TIMESHEET,
      },
      {
        slug: TIMESHEET_PERMISSIONS.WRITE,
        name: 'Write timesheet',
        description: 'Clock time, edit open periods, and submit timesheets',
        module: ADDON_SLUGS.TIMESHEET,
      },
      {
        slug: TIMESHEET_PERMISSIONS.MANAGE,
        name: 'Manage timesheet',
        description: 'Approve periods, configure policy, and lock weeks',
        module: ADDON_SLUGS.TIMESHEET,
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
    return [];
  }

  registerWidgets(): WidgetDefinition[] {
    return [];
  }

  registerSettings(): SettingsSchema[] {
    return [];
  }

  async onInstall(tenantId: string) {
    await this.defaults.ensureSettings(tenantId);
  }

  async onActivate(tenantId: string) {
    await this.defaults.ensureSettings(tenantId);
  }
}

export const timesheetAddonProvider = {
  provide: ADDON_MODULE,
  useClass: TimesheetAddon,
};
