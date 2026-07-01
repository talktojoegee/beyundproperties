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
import { LeaveDefaultsService } from './application/leave-defaults.service';

export const LEAVE_PERMISSIONS = {
  READ: 'leave:read',
  MANAGE: 'leave:manage',
} as const;

@Injectable()
export class LeaveAddon implements IAddonModule {
  constructor(private readonly defaults: LeaveDefaultsService) {}

  readonly metadata = {
    id: ADDON_SLUGS.LEAVE,
    slug: ADDON_SLUGS.LEAVE,
    name: 'Leave Management',
    version: '1.0.0',
    description: 'Employee leave requests, balances, and approvals',
  };

  registerPermissions(): PermissionDefinition[] {
    return [
      {
        slug: LEAVE_PERMISSIONS.READ,
        name: 'Read leave',
        description: 'View leave applications, balances, and calendar',
        module: ADDON_SLUGS.LEAVE,
      },
      {
        slug: LEAVE_PERMISSIONS.MANAGE,
        name: 'Manage leave',
        description: 'Approve, reject, and configure leave types',
        module: ADDON_SLUGS.LEAVE,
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
    await this.defaults.ensureLeaveTypes(tenantId);
  }

  async onActivate(tenantId: string) {
    await this.defaults.ensureLeaveTypes(tenantId);
  }
}

export const leaveAddonProvider = {
  provide: ADDON_MODULE,
  useClass: LeaveAddon,
};
