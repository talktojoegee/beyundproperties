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

export const BULK_SMS_PERMISSIONS = {
  READ: 'bulk-sms:read',
  SEND: 'bulk-sms:send',
  MANAGE: 'bulk-sms:manage',
  WALLET: 'bulk-sms:wallet',
} as const;

@Injectable()
export class BulkSmsAddon implements IAddonModule {
  readonly metadata = {
    id: ADDON_SLUGS.BULK_SMS,
    slug: ADDON_SLUGS.BULK_SMS,
    name: 'Bulk SMS',
    version: '1.0.0',
    description:
      'Send bulk SMS, manage phone groups and sender IDs, and top up an SMS wallet',
  };

  registerPermissions(): PermissionDefinition[] {
    return [
      {
        slug: BULK_SMS_PERMISSIONS.READ,
        name: 'Read Bulk SMS',
        description:
          'View wallet, history, schedules, phone groups, and sender IDs',
        module: ADDON_SLUGS.BULK_SMS,
      },
      {
        slug: BULK_SMS_PERMISSIONS.SEND,
        name: 'Send Bulk SMS',
        description: 'Preview, send, and schedule bulk SMS messages',
        module: ADDON_SLUGS.BULK_SMS,
      },
      {
        slug: BULK_SMS_PERMISSIONS.MANAGE,
        name: 'Manage Bulk SMS',
        description: 'Manage phone groups and sender IDs',
        module: ADDON_SLUGS.BULK_SMS,
      },
      {
        slug: BULK_SMS_PERMISSIONS.WALLET,
        name: 'Manage SMS wallet',
        description: 'Top up and manage the SMS wallet',
        module: ADDON_SLUGS.BULK_SMS,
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

  async onInstall(_tenantId: string) {
    return undefined;
  }

  async onActivate(_tenantId: string) {
    return undefined;
  }
}

export const bulkSmsAddonProvider = {
  provide: ADDON_MODULE,
  useClass: BulkSmsAddon,
};
