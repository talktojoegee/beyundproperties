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
  AI_ASSISTANT_PERMISSION_LABELS,
  AI_ASSISTANT_PERMISSIONS,
} from '@saas/constants';
import { AiSettingsService } from './application/ai-settings.service';

export { AI_ASSISTANT_PERMISSIONS };

@Injectable()
export class AiAssistantAddon implements IAddonModule {
  constructor(private readonly settings: AiSettingsService) {}

  readonly metadata = {
    id: ADDON_SLUGS.AI_ASSISTANT,
    slug: ADDON_SLUGS.AI_ASSISTANT,
    name: 'AI Assistant',
    version: '1.0.0',
    description:
      'Your insightful tool for a productive day — search, summaries, reports, and workflow help',
  };

  registerPermissions(): PermissionDefinition[] {
    return AI_ASSISTANT_PERMISSION_LABELS.map((item) => ({
      slug: item.slug,
      name: item.name,
      description: item.description,
      module: ADDON_SLUGS.AI_ASSISTANT,
    }));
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
        id: ADDON_SLUGS.AI_ASSISTANT,
        label: 'AI Assistant',
        href: '/ai-assistant',
        icon: 'ai-assistant',
        permission: AI_ASSISTANT_PERMISSIONS.READ,
        addonSlug: ADDON_SLUGS.AI_ASSISTANT,
        children: [
          {
            id: 'ai-assistant-knowledge',
            label: 'Knowledge base',
            href: '/ai-assistant/knowledge',
            permission: AI_ASSISTANT_PERMISSIONS.MANAGE_KNOWLEDGE,
            addonSlug: ADDON_SLUGS.AI_ASSISTANT,
          },
          {
            id: 'ai-assistant-settings',
            label: 'Settings',
            href: '/ai-assistant/settings',
            permission: AI_ASSISTANT_PERMISSIONS.MANAGE,
            addonSlug: ADDON_SLUGS.AI_ASSISTANT,
          },
          {
            id: 'ai-assistant-audit',
            label: 'Audit log',
            href: '/ai-assistant/audit',
            permission: AI_ASSISTANT_PERMISSIONS.VIEW_AUDIT,
            addonSlug: ADDON_SLUGS.AI_ASSISTANT,
          },
        ],
      },
    ];
  }

  registerWidgets(): WidgetDefinition[] {
    return [
      {
        id: 'ai-daily-briefing',
        title: 'AI Daily Briefing',
        component: 'AiDailyBriefingWidget',
        permission: AI_ASSISTANT_PERMISSIONS.READ,
        addonSlug: ADDON_SLUGS.AI_ASSISTANT,
        defaultSize: { w: 12, h: 4 },
      },
    ];
  }

  registerSettings(): SettingsSchema[] {
    return [];
  }

  async onInstall(tenantId: string) {
    await this.settings.getOrCreate(tenantId);
  }

  async onActivate(tenantId: string) {
    await this.settings.getOrCreate(tenantId);
  }
}

export const aiAssistantAddonProvider = {
  provide: ADDON_MODULE,
  useClass: AiAssistantAddon,
};
