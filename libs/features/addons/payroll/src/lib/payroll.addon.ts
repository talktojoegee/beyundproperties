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
import { ADDON_SLUGS, PAYROLL_NAV_OPERATIONS } from '@saas/constants';
import { PayrollSettingsService } from './application/payroll-settings.service';

export const PAYROLL_PERMISSIONS = {
  READ: 'payroll:read',
  MANAGE: 'payroll:manage',
} as const;

@Injectable()
export class PayrollAddon implements IAddonModule {
  constructor(private readonly settings: PayrollSettingsService) {}

  readonly metadata = {
    id: ADDON_SLUGS.PAYROLL,
    slug: ADDON_SLUGS.PAYROLL,
    name: 'Payroll',
    version: '1.0.0',
    description:
      'Nigeria-compliant payroll processing, PAYE, and payslip management',
  };

  registerPermissions(): PermissionDefinition[] {
    return [
      {
        slug: PAYROLL_PERMISSIONS.READ,
        name: 'Read payroll',
        description: 'View payroll runs, payslips, and tax settings',
        module: ADDON_SLUGS.PAYROLL,
      },
      {
        slug: PAYROLL_PERMISSIONS.MANAGE,
        name: 'Manage payroll',
        description: 'Create pay runs, approve payroll, and update tax settings',
        module: ADDON_SLUGS.PAYROLL,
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
      item: (typeof PAYROLL_NAV_OPERATIONS)[number],
    ): NavigationItem => ({
      id: item.id,
      label: item.label,
      href: item.href,
      permission: PAYROLL_PERMISSIONS.READ,
      addonSlug: ADDON_SLUGS.PAYROLL,
    });

    return [
      {
        id: ADDON_SLUGS.PAYROLL,
        label: 'Payroll',
        href: '/payroll',
        icon: 'payroll',
        permission: PAYROLL_PERMISSIONS.READ,
        addonSlug: ADDON_SLUGS.PAYROLL,
        children: PAYROLL_NAV_OPERATIONS.map(mapNav),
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
    await this.settings.ensureSettings(tenantId);
  }

  async onActivate(tenantId: string) {
    await this.settings.ensureSettings(tenantId);
  }
}

export const payrollAddonProvider = {
  provide: ADDON_MODULE,
  useClass: PayrollAddon,
};
