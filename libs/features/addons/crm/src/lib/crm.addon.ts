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
import { ADDON_SLUGS, CRM_NAV_OPERATIONS, CrmNavItem } from '@saas/constants';
import { CrmDefaultsService } from './application/crm-defaults.service';
import { CrmLeadService } from './application/crm-lead.service';
import { CrmPipelineStageService } from './application/crm-pipeline-stage.service';

export const CRM_PERMISSIONS = {
  READ: 'crm:read',
  CREATE: 'crm:create',
  UPDATE: 'crm:update',
  DELETE: 'crm:delete',
} as const;

@Injectable()
export class CrmAddon implements IAddonModule {
  constructor(
    private readonly pipelineStages: CrmPipelineStageService,
    private readonly leads: CrmLeadService,
    private readonly defaults: CrmDefaultsService,
  ) {}

  readonly metadata = {
    id: ADDON_SLUGS.CRM,
    slug: ADDON_SLUGS.CRM,
    name: 'CRM',
    version: '1.0.0',
    description: 'Customer relationship management',
  };

  registerPermissions(): PermissionDefinition[] {
    return [
      {
        slug: CRM_PERMISSIONS.READ,
        name: 'Read CRM',
        description: 'View CRM contacts and leads',
        module: ADDON_SLUGS.CRM,
      },
      {
        slug: CRM_PERMISSIONS.CREATE,
        name: 'Create CRM Records',
        description: 'Create contacts and leads',
        module: ADDON_SLUGS.CRM,
      },
      {
        slug: CRM_PERMISSIONS.UPDATE,
        name: 'Update CRM Records',
        description: 'Update contacts and leads',
        module: ADDON_SLUGS.CRM,
      },
      {
        slug: CRM_PERMISSIONS.DELETE,
        name: 'Archive CRM Records',
        description: 'Archive contacts and leads',
        module: ADDON_SLUGS.CRM,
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
    const mapNav = (item: CrmNavItem): NavigationItem => ({
      id: item.id,
      label: item.label,
      href: item.href,
      permission: CRM_PERMISSIONS.READ,
      addonSlug: ADDON_SLUGS.CRM,
      children: item.children?.map(mapNav),
    });

    return [
      {
        id: 'crm',
        label: 'CRM',
        href: '/crm',
        icon: 'users',
        permission: CRM_PERMISSIONS.READ,
        addonSlug: ADDON_SLUGS.CRM,
        children: CRM_NAV_OPERATIONS.map(mapNav),
      },
    ];
  }

  registerWidgets(): WidgetDefinition[] {
    return [
      {
        id: 'crm-leads-summary',
        title: 'New Leads',
        component: 'CrmLeadsWidget',
        permission: CRM_PERMISSIONS.READ,
        addonSlug: ADDON_SLUGS.CRM,
        defaultSize: { w: 4, h: 2 },
      },
    ];
  }

  registerSettings(): SettingsSchema[] {
    return [
      {
        namespace: `addon.${ADDON_SLUGS.CRM}`,
        schema: {
          type: 'object',
          properties: {
            defaultPipeline: { type: 'string' },
          },
        },
      },
    ];
  }

  async onInstall(tenantId: string) {
    await this.pipelineStages.ensureDefaults(tenantId);
    await this.leads.backfillLeadContacts(tenantId);
    await this.defaults.ensureTenantDefaults(tenantId);
  }
}

export const crmAddonProvider = {
  provide: ADDON_MODULE,
  useClass: CrmAddon,
};
