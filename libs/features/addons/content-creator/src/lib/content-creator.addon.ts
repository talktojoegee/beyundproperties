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
  CONTENT_CREATOR_NAV,
  ContentCreatorNavItem,
} from '@saas/constants';
import { ContentCreatorDefaultsService } from './application/content-creator-defaults.service';

export const CONTENT_CREATOR_PERMISSIONS = {
  READ: 'content-creator:read',
  CREATE: 'content-creator:create',
  UPDATE: 'content-creator:update',
  PUBLISH: 'content-creator:publish',
  MANAGE_ACCOUNTS: 'content-creator:manage_accounts',
  MANAGE_SETTINGS: 'content-creator:manage_settings',
  MANAGE_AUTOMATIONS: 'content-creator:manage_automations',
  AI_AGENT: 'content-creator:ai_agent',
} as const;

@Injectable()
export class ContentCreatorAddon implements IAddonModule {
  constructor(private readonly defaults: ContentCreatorDefaultsService) {}

  readonly metadata = {
    id: ADDON_SLUGS.CONTENT_CREATOR,
    slug: ADDON_SLUGS.CONTENT_CREATOR,
    name: 'Content Creator Suite',
    version: '1.0.0',
    description:
      'AI-assisted content creation, multi-platform publishing, scheduling, and analytics',
  };

  registerPermissions(): PermissionDefinition[] {
    return [
      {
        slug: CONTENT_CREATOR_PERMISSIONS.READ,
        name: 'Read Content Creator',
        description: 'View dashboard, library, calendar, and analytics',
        module: ADDON_SLUGS.CONTENT_CREATOR,
      },
      {
        slug: CONTENT_CREATOR_PERMISSIONS.CREATE,
        name: 'Create Content',
        description: 'Create and edit drafts and media assets',
        module: ADDON_SLUGS.CONTENT_CREATOR,
      },
      {
        slug: CONTENT_CREATOR_PERMISSIONS.UPDATE,
        name: 'Update Content',
        description: 'Edit content, brand kit, and campaigns',
        module: ADDON_SLUGS.CONTENT_CREATOR,
      },
      {
        slug: CONTENT_CREATOR_PERMISSIONS.PUBLISH,
        name: 'Publish Content',
        description: 'Schedule and publish content to social accounts',
        module: ADDON_SLUGS.CONTENT_CREATOR,
      },
      {
        slug: CONTENT_CREATOR_PERMISSIONS.MANAGE_ACCOUNTS,
        name: 'Manage Social Accounts',
        description: 'Connect and disconnect social accounts',
        module: ADDON_SLUGS.CONTENT_CREATOR,
      },
      {
        slug: CONTENT_CREATOR_PERMISSIONS.MANAGE_SETTINGS,
        name: 'Manage Content Creator Settings',
        description: 'Configure workspace settings and integrations',
        module: ADDON_SLUGS.CONTENT_CREATOR,
      },
      {
        slug: CONTENT_CREATOR_PERMISSIONS.MANAGE_AUTOMATIONS,
        name: 'Manage Automations',
        description: 'Create and manage content automations',
        module: ADDON_SLUGS.CONTENT_CREATOR,
      },
      {
        slug: CONTENT_CREATOR_PERMISSIONS.AI_AGENT,
        name: 'Use AI Creator Agent',
        description: 'Run AI agent tasks within granted permission levels',
        module: ADDON_SLUGS.CONTENT_CREATOR,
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
    const mapNav = (item: ContentCreatorNavItem): NavigationItem => ({
      id: item.id,
      label: item.label,
      href: item.href,
      permission: CONTENT_CREATOR_PERMISSIONS.READ,
      addonSlug: ADDON_SLUGS.CONTENT_CREATOR,
      children: item.children?.map(mapNav),
    });

    return [
      {
        id: 'content-creator',
        label: 'Content Creator',
        href: '/content-creator',
        icon: 'sparkles',
        permission: CONTENT_CREATOR_PERMISSIONS.READ,
        addonSlug: ADDON_SLUGS.CONTENT_CREATOR,
        children: CONTENT_CREATOR_NAV.map(mapNav),
      },
    ];
  }

  registerWidgets(): WidgetDefinition[] {
    return [
      {
        id: 'content-creator-summary',
        title: 'Content Creator',
        component: 'ContentCreatorSummaryWidget',
        permission: CONTENT_CREATOR_PERMISSIONS.READ,
        addonSlug: ADDON_SLUGS.CONTENT_CREATOR,
        defaultSize: { w: 4, h: 2 },
      },
    ];
  }

  registerSettings(): SettingsSchema[] {
    return [
      {
        namespace: `addon.${ADDON_SLUGS.CONTENT_CREATOR}`,
        schema: {
          type: 'object',
          properties: {
            timezone: { type: 'string' },
            aiPermissionLevel: { type: 'string' },
          },
        },
      },
    ];
  }

  async onInstall(tenantId: string) {
    await this.defaults.ensureTenantDefaults(tenantId);
  }

  async onActivate(tenantId: string) {
    await this.defaults.ensureTenantDefaults(tenantId);
  }
}

export const contentCreatorAddonProvider = {
  provide: ADDON_MODULE,
  useClass: ContentCreatorAddon,
};
