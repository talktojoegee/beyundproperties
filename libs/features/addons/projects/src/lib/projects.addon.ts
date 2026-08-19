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
import { ADDON_SLUGS, PROJECTS_NAV_OPERATIONS } from '@saas/constants';

export const PROJECTS_PERMISSIONS = {
  READ: 'projects:read',
  MANAGE: 'projects:manage',
} as const;

@Injectable()
export class ProjectsAddon implements IAddonModule {
  readonly metadata = {
    id: ADDON_SLUGS.PROJECTS,
    slug: ADDON_SLUGS.PROJECTS,
    name: 'Projects',
    version: '1.0.0',
    description:
      'Project planning, milestones, tasks, kanban boards, and team collaboration',
  };

  registerPermissions(): PermissionDefinition[] {
    return [
      {
        slug: PROJECTS_PERMISSIONS.READ,
        name: 'Read projects',
        description: 'View projects, tasks, milestones, and boards',
        module: ADDON_SLUGS.PROJECTS,
      },
      {
        slug: PROJECTS_PERMISSIONS.MANAGE,
        name: 'Manage projects',
        description: 'Create and update projects, tasks, milestones, and teams',
        module: ADDON_SLUGS.PROJECTS,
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
    const mapNav = (
      item: (typeof PROJECTS_NAV_OPERATIONS)[number],
    ): NavigationItem => ({
      id: item.id,
      label: item.label,
      href: item.href,
      permission: PROJECTS_PERMISSIONS.READ,
      addonSlug: ADDON_SLUGS.PROJECTS,
    });

    return [
      {
        id: ADDON_SLUGS.PROJECTS,
        label: 'Projects',
        href: '/projects',
        icon: 'projects',
        permission: PROJECTS_PERMISSIONS.READ,
        addonSlug: ADDON_SLUGS.PROJECTS,
        children: PROJECTS_NAV_OPERATIONS.map(mapNav),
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

export const projectsAddonProvider = {
  provide: ADDON_MODULE,
  useClass: ProjectsAddon,
};
