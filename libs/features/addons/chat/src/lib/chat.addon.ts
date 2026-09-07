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

export const CHAT_PERMISSIONS = {
  READ: 'chat:read',
  WRITE: 'chat:write',
  MANAGE: 'chat:manage',
} as const;

@Injectable()
export class ChatAddon implements IAddonModule {
  readonly metadata = {
    id: ADDON_SLUGS.CHAT,
    slug: ADDON_SLUGS.CHAT,
    name: 'Chat',
    version: '1.0.0',
    description:
      'Real-time team chat with groups, emoji, file sharing, and notifications',
  };

  registerPermissions(): PermissionDefinition[] {
    return [
      {
        slug: CHAT_PERMISSIONS.READ,
        name: 'Read chat',
        description: 'View chats and message history',
        module: ADDON_SLUGS.CHAT,
      },
      {
        slug: CHAT_PERMISSIONS.WRITE,
        name: 'Send chat messages',
        description: 'Send messages, emoji, and file attachments',
        module: ADDON_SLUGS.CHAT,
      },
      {
        slug: CHAT_PERMISSIONS.MANAGE,
        name: 'Manage chat rooms',
        description: 'Create groups and manage membership',
        module: ADDON_SLUGS.CHAT,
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
        id: ADDON_SLUGS.CHAT,
        label: 'Chat',
        href: '/chat',
        icon: 'chat',
        permission: CHAT_PERMISSIONS.READ,
        addonSlug: ADDON_SLUGS.CHAT,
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

export const chatAddonProvider = {
  provide: ADDON_MODULE,
  useClass: ChatAddon,
};
