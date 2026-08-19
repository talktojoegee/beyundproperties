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
  WORKFLOW_NAV_OPERATIONS,
  WORKFLOW_PERMISSION_LABELS,
  WorkflowNavItem,
} from '@saas/constants';
import { WorkflowDefaultsService } from './application/workflow-defaults.service';

export const WORKFLOW_PERMISSIONS = {
  READ: 'workflow:read',
  CREATE: 'workflow:create',
  SUBMIT: 'workflow:submit',
  APPROVE: 'workflow:approve',
  FINAL_APPROVE: 'workflow:final_approve',
  REJECT: 'workflow:reject',
  RETURN: 'workflow:return',
  DELEGATE: 'workflow:delegate',
  REASSIGN: 'workflow:reassign',
  MANAGE: 'workflow:manage',
  MANAGE_TYPES: 'workflow:manage_types',
  MANAGE_AUTHORIZATION: 'workflow:manage_authorization',
  VIEW_AUDIT: 'workflow:view_audit',
} as const;

@Injectable()
export class WorkflowAddon implements IAddonModule {
  constructor(private readonly defaults: WorkflowDefaultsService) {}

  readonly metadata = {
    id: ADDON_SLUGS.WORKFLOW,
    slug: ADDON_SLUGS.WORKFLOW,
    name: 'Workflow & Approvals',
    version: '1.0.0',
    description:
      'Configurable multi-step approval workflows with audit trails and authorization limits',
  };

  registerPermissions(): PermissionDefinition[] {
    return WORKFLOW_PERMISSION_LABELS.map((item) => ({
      slug: item.slug,
      name: item.name,
      description: item.description,
      module: ADDON_SLUGS.WORKFLOW,
    }));
  }

  registerEventHandlers(): EventHandlerRegistration[] {
    return [];
  }

  registerCronJobs(): CronJobDefinition[] {
    return [];
  }

  registerNavigation(): NavigationItem[] {
    const mapNav = (item: WorkflowNavItem): NavigationItem => ({
      id: item.id,
      label: item.label,
      href: item.href,
      permission: WORKFLOW_PERMISSIONS.READ,
      addonSlug: ADDON_SLUGS.WORKFLOW,
      children: item.children?.map(mapNav),
    });

    return [
      {
        id: ADDON_SLUGS.WORKFLOW,
        label: 'Workflow',
        href: '/workflow',
        icon: 'workflow',
        permission: WORKFLOW_PERMISSIONS.READ,
        addonSlug: ADDON_SLUGS.WORKFLOW,
        children: WORKFLOW_NAV_OPERATIONS.map(mapNav),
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
    await this.defaults.ensureWorkflowTypes(tenantId);
  }

  async onActivate(tenantId: string) {
    await this.defaults.ensureWorkflowTypes(tenantId);
  }
}

export const workflowAddonProvider = {
  provide: ADDON_MODULE,
  useClass: WorkflowAddon,
};
