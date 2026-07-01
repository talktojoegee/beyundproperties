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
import { ACCOUNTING_NAV_OPERATIONS, ADDON_SLUGS } from '@saas/constants';
import { AccountingDefaultsService } from './application/accounting-defaults.service';

export const ACCOUNTING_PERMISSIONS = {
  READ: 'accounting:read',
  CREATE: 'accounting:create',
  UPDATE: 'accounting:update',
  POST: 'accounting:post',
  VOID: 'accounting:void',
  RECONCILE: 'accounting:reconcile',
} as const;

@Injectable()
export class AccountingAddon implements IAddonModule {
  constructor(private readonly defaults: AccountingDefaultsService) {}

  readonly metadata = {
    id: ADDON_SLUGS.ACCOUNTING,
    slug: ADDON_SLUGS.ACCOUNTING,
    name: 'Accounting',
    version: '1.0.0',
    description: 'Double-entry accounting and general ledger',
  };

  registerPermissions(): PermissionDefinition[] {
    return [
      {
        slug: ACCOUNTING_PERMISSIONS.READ,
        name: 'Read Accounting',
        description: 'View chart of accounts, journal entries, and reports',
        module: ADDON_SLUGS.ACCOUNTING,
      },
      {
        slug: ACCOUNTING_PERMISSIONS.CREATE,
        name: 'Create Accounting Records',
        description: 'Create accounts, journal entries, and bank transactions',
        module: ADDON_SLUGS.ACCOUNTING,
      },
      {
        slug: ACCOUNTING_PERMISSIONS.UPDATE,
        name: 'Update Accounting Records',
        description: 'Edit draft journal entries and custom accounts',
        module: ADDON_SLUGS.ACCOUNTING,
      },
      {
        slug: ACCOUNTING_PERMISSIONS.POST,
        name: 'Post to Ledger',
        description: 'Post CRM documents and draft journal entries',
        module: ADDON_SLUGS.ACCOUNTING,
      },
      {
        slug: ACCOUNTING_PERMISSIONS.VOID,
        name: 'Void Journal Entries',
        description: 'Void posted journal entries',
        module: ADDON_SLUGS.ACCOUNTING,
      },
      {
        slug: ACCOUNTING_PERMISSIONS.RECONCILE,
        name: 'Reconcile Bank Accounts',
        description: 'Match bank transactions to journal lines',
        module: ADDON_SLUGS.ACCOUNTING,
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
      item: (typeof ACCOUNTING_NAV_OPERATIONS)[number],
    ): NavigationItem => ({
      id: item.id,
      label: item.label,
      href: item.href,
      permission: ACCOUNTING_PERMISSIONS.READ,
      addonSlug: ADDON_SLUGS.ACCOUNTING,
      children: item.children?.map(mapNav),
    });

    return [
      {
        id: 'accounting',
        label: 'Accounting',
        href: '/accounting',
        icon: 'calculator',
        permission: ACCOUNTING_PERMISSIONS.READ,
        addonSlug: ADDON_SLUGS.ACCOUNTING,
        children: ACCOUNTING_NAV_OPERATIONS.map(mapNav),
      },
    ];
  }

  registerWidgets(): WidgetDefinition[] {
    return [];
  }

  registerSettings(): SettingsSchema[] {
    return [
      {
        namespace: `addon.${ADDON_SLUGS.ACCOUNTING}`,
        schema: {
          type: 'object',
          properties: {
            cashAccountId: { type: 'string' },
            accountsReceivableAccountId: { type: 'string' },
            accountsPayableAccountId: { type: 'string' },
            revenueAccountId: { type: 'string' },
            vatAccountId: { type: 'string' },
            taxAccountId: { type: 'string' },
            discountAccountId: { type: 'string' },
            expenseAccountId: { type: 'string' },
            salaryAccountId: { type: 'string' },
            costOfGoodsSoldAccountId: { type: 'string' },
          },
        },
      },
    ];
  }

  async onInstall(tenantId: string) {
    await this.defaults.ensureTenantDefaults(tenantId);
  }
}

export const accountingAddonProvider = {
  provide: ADDON_MODULE,
  useClass: AccountingAddon,
};
