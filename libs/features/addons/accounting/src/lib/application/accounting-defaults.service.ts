import { Injectable } from '@nestjs/common';
import { ACCOUNTING_SETTINGS_UNIQUE_FIELDS } from '@saas/constants';
import { PrismaService } from '@saas/database';
import {
  DEFAULT_CHART_OF_ACCOUNTS,
  SYSTEM_ACCOUNT_CODES,
} from '../accounting.constants';

const SETTINGS_CODE_MAP = {
  cashAccountId: SYSTEM_ACCOUNT_CODES.CASH,
  accountsReceivableAccountId: SYSTEM_ACCOUNT_CODES.ACCOUNTS_RECEIVABLE,
  accountsPayableAccountId: SYSTEM_ACCOUNT_CODES.ACCOUNTS_PAYABLE,
  revenueAccountId: SYSTEM_ACCOUNT_CODES.SALES_REVENUE,
  vatAccountId: SYSTEM_ACCOUNT_CODES.VAT_PAYABLE,
  taxAccountId: SYSTEM_ACCOUNT_CODES.TAX_PAYABLE,
  discountAccountId: SYSTEM_ACCOUNT_CODES.SALES_DISCOUNT,
  expenseAccountId: SYSTEM_ACCOUNT_CODES.OPERATING_EXPENSES,
  salaryAccountId: SYSTEM_ACCOUNT_CODES.SALARY_EXPENSE,
  costOfGoodsSoldAccountId: SYSTEM_ACCOUNT_CODES.COST_OF_GOODS_SOLD,
} as const;

@Injectable()
export class AccountingDefaultsService {
  constructor(private readonly prisma: PrismaService) {}

  async ensureTenantDefaults(tenantId: string) {
    for (const account of DEFAULT_CHART_OF_ACCOUNTS) {
      await this.prisma.accountingAccount.upsert({
        where: {
          tenantId_code: {
            tenantId,
            code: account.code,
          },
        },
        create: {
          tenantId,
          code: account.code,
          name: account.name,
          type: account.type,
          description: account.description,
          isSystem: true,
        },
        update: {
          name: account.name,
          type: account.type,
          description: account.description,
          isSystem: true,
          isActive: true,
        },
      });
    }

    await this.ensureSettingsDefaults(tenantId);
  }

  async ensureSettingsDefaults(tenantId: string) {
    const accounts = await this.prisma.accountingAccount.findMany({
      where: { tenantId, isActive: true },
    });
    const byCode = new Map(accounts.map((account) => [account.code, account]));

    const data = Object.fromEntries(
      ACCOUNTING_SETTINGS_UNIQUE_FIELDS.map((field) => {
        const code = SETTINGS_CODE_MAP[field];
        const account = byCode.get(code);
        return [field, account?.id ?? null];
      }),
    );

    await this.prisma.accountingSettings.upsert({
      where: { tenantId },
      create: { tenantId, ...data },
      update: {},
    });
  }

  async backfillMissingSettings(tenantId: string) {
    const settings = await this.prisma.accountingSettings.findUnique({
      where: { tenantId },
    });
    if (!settings) {
      return;
    }

    const accounts = await this.prisma.accountingAccount.findMany({
      where: { tenantId, isActive: true },
    });
    const byCode = new Map(accounts.map((account) => [account.code, account]));

    const patch = Object.fromEntries(
      ACCOUNTING_SETTINGS_UNIQUE_FIELDS.flatMap((field) => {
        if (settings[field]) {
          return [];
        }
        const code = SETTINGS_CODE_MAP[field];
        const account = byCode.get(code);
        return account ? [[field, account.id]] : [];
      }),
    );

    if (Object.keys(patch).length === 0) {
      return;
    }

    await this.prisma.accountingSettings.update({
      where: { tenantId },
      data: patch,
    });
  }
}
