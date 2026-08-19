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

export const AGENTS_PERMISSIONS = {
  READ: 'agents:read',
  MANAGE: 'agents:manage',
} as const;

@Injectable()
export class AgentsAddon implements IAddonModule {
  readonly metadata = {
    id: ADDON_SLUGS.AGENTS,
    slug: ADDON_SLUGS.AGENTS,
    name: 'Agents',
    version: '1.0.0',
    description:
      'Sales agents, property assignments, and commission on payments and sales',
  };

  registerPermissions(): PermissionDefinition[] {
    return [
      {
        slug: AGENTS_PERMISSIONS.READ,
        name: 'Read agents',
        description: 'View agents, assignments, commissions, and payouts',
        module: ADDON_SLUGS.AGENTS,
      },
      {
        slug: AGENTS_PERMISSIONS.MANAGE,
        name: 'Manage agents',
        description:
          'Create agents, assign listings, accrue commissions, and process payouts',
        module: ADDON_SLUGS.AGENTS,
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

export const agentsAddonProvider = {
  provide: ADDON_MODULE,
  useClass: AgentsAddon,
};
