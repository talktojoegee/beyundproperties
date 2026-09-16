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

export const MEMO_PERMISSIONS = {
  READ: 'memo:read',
  WRITE: 'memo:write',
  MANAGE: 'memo:manage',
} as const;

@Injectable()
export class MemoAddon implements IAddonModule {
  readonly metadata = {
    id: ADDON_SLUGS.MEMO,
    slug: ADDON_SLUGS.MEMO,
    name: 'Memo',
    version: '1.0.0',
    description:
      'Formal internal memos, circulars, notices, and directives with acknowledgement tracking',
  };

  registerPermissions(): PermissionDefinition[] {
    return [
      {
        slug: MEMO_PERMISSIONS.READ,
        name: 'Read memos',
        description: 'View inbox memos and acknowledge directives',
        module: ADDON_SLUGS.MEMO,
      },
      {
        slug: MEMO_PERMISSIONS.WRITE,
        name: 'Issue memos',
        description: 'Draft and publish internal memos and circulars',
        module: ADDON_SLUGS.MEMO,
      },
      {
        slug: MEMO_PERMISSIONS.MANAGE,
        name: 'Manage memos',
        description: 'Archive memos and oversee distribution',
        module: ADDON_SLUGS.MEMO,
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
        id: ADDON_SLUGS.MEMO,
        label: 'Memo',
        href: '/memo',
        icon: 'memo',
        permission: MEMO_PERMISSIONS.READ,
        addonSlug: ADDON_SLUGS.MEMO,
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

export const memoAddonProvider = {
  provide: ADDON_MODULE,
  useClass: MemoAddon,
};
