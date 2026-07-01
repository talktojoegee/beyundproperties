import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@saas/database';
import { UpdateAccountingSettingsInput } from '@saas/validation';
import { AccountingDefaultsService } from './accounting-defaults.service';

const settingsInclude = {
  cashAccount: true,
  accountsReceivableAccount: true,
  accountsPayableAccount: true,
  revenueAccount: true,
  vatAccount: true,
  taxAccount: true,
  discountAccount: true,
  expenseAccount: true,
  salaryAccount: true,
  costOfGoodsSoldAccount: true,
} as const;

@Injectable()
export class AccountingSettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly defaults: AccountingDefaultsService,
  ) {}

  async getSettings(tenantId: string) {
    await this.defaults.ensureTenantDefaults(tenantId);
    await this.defaults.backfillMissingSettings(tenantId);
    const settings = await this.requireSettingsRow(tenantId);
    return this.toDto(settings);
  }

  async updateSettings(tenantId: string, input: UpdateAccountingSettingsInput) {
    await this.defaults.ensureTenantDefaults(tenantId);
    await this.validateAccountAssignments(tenantId, input);

    const updated = await this.prisma.accountingSettings.update({
      where: { tenantId },
      data: input,
      include: settingsInclude,
    });

    return this.toDto(updated);
  }

  async resolvePostingAccounts(tenantId: string) {
    await this.defaults.ensureTenantDefaults(tenantId);
    await this.defaults.backfillMissingSettings(tenantId);
    const settings = await this.requireSettingsRow(tenantId);

    const requireAccount = (
      account:
        | {
            id: string;
            code: string;
            name: string;
            type: string;
            isActive: boolean;
          }
        | null
        | undefined,
      label: string,
    ) => {
      if (!account || !account.isActive) {
        throw new BadRequestException(
          `${label} is not configured. Update accounting settings.`,
        );
      }
      return account;
    };

    return {
      cash: requireAccount(settings.cashAccount, 'Cash account'),
      ar: requireAccount(
        settings.accountsReceivableAccount,
        'Accounts receivable account',
      ),
      ap: requireAccount(
        settings.accountsPayableAccount,
        'Accounts payable account',
      ),
      revenue: requireAccount(settings.revenueAccount, 'Revenue account'),
      vat: requireAccount(settings.vatAccount, 'VAT account'),
      tax: requireAccount(settings.taxAccount, 'Tax account'),
      discount: settings.discountAccount,
      expense: requireAccount(settings.expenseAccount, 'Expense account'),
      salary: requireAccount(settings.salaryAccount, 'Salary account'),
      cogs: requireAccount(
        settings.costOfGoodsSoldAccount,
        'Cost of goods sold account',
      ),
    };
  }

  private async requireSettingsRow(tenantId: string) {
    const settings = await this.prisma.accountingSettings.findUnique({
      where: { tenantId },
      include: settingsInclude,
    });

    if (!settings) {
      throw new NotFoundException('Accounting settings not found');
    }

    return settings;
  }

  private async validateAccountAssignments(
    tenantId: string,
    input: UpdateAccountingSettingsInput,
  ) {
    const entries = Object.entries(input).filter(
      ([, value]) => value !== undefined,
    ) as Array<[keyof UpdateAccountingSettingsInput, string | null]>;

    for (const [field, accountId] of entries) {
      if (!accountId) {
        continue;
      }

      const account = await this.prisma.accountingAccount.findFirst({
        where: { id: accountId, tenantId, isActive: true },
      });

      if (!account) {
        throw new BadRequestException(`Invalid account for ${field}`);
      }
    }
  }

  private toDto(
    settings: NonNullable<
      Awaited<ReturnType<typeof this.prisma.accountingSettings.findUnique>>
    > & {
      cashAccount: {
        id: string;
        code: string;
        name: string;
        type: string;
      } | null;
      accountsReceivableAccount: {
        id: string;
        code: string;
        name: string;
        type: string;
      } | null;
      accountsPayableAccount: {
        id: string;
        code: string;
        name: string;
        type: string;
      } | null;
      revenueAccount: {
        id: string;
        code: string;
        name: string;
        type: string;
      } | null;
      vatAccount: {
        id: string;
        code: string;
        name: string;
        type: string;
      } | null;
      taxAccount: {
        id: string;
        code: string;
        name: string;
        type: string;
      } | null;
      discountAccount: {
        id: string;
        code: string;
        name: string;
        type: string;
      } | null;
      expenseAccount: {
        id: string;
        code: string;
        name: string;
        type: string;
      } | null;
      salaryAccount: {
        id: string;
        code: string;
        name: string;
        type: string;
      } | null;
      costOfGoodsSoldAccount: {
        id: string;
        code: string;
        name: string;
        type: string;
      } | null;
    },
  ) {
    const accountSummary = (
      account: {
        id: string;
        code: string;
        name: string;
        type: string;
      } | null,
    ) =>
      account
        ? {
            id: account.id,
            code: account.code,
            name: account.name,
            type: account.type,
          }
        : null;

    return {
      cashAccountId: settings.cashAccountId,
      accountsReceivableAccountId: settings.accountsReceivableAccountId,
      accountsPayableAccountId: settings.accountsPayableAccountId,
      revenueAccountId: settings.revenueAccountId,
      vatAccountId: settings.vatAccountId,
      taxAccountId: settings.taxAccountId,
      discountAccountId: settings.discountAccountId,
      expenseAccountId: settings.expenseAccountId,
      salaryAccountId: settings.salaryAccountId,
      costOfGoodsSoldAccountId: settings.costOfGoodsSoldAccountId,
      cashAccount: accountSummary(settings.cashAccount),
      accountsReceivableAccount: accountSummary(
        settings.accountsReceivableAccount,
      ),
      accountsPayableAccount: accountSummary(settings.accountsPayableAccount),
      revenueAccount: accountSummary(settings.revenueAccount),
      vatAccount: accountSummary(settings.vatAccount),
      taxAccount: accountSummary(settings.taxAccount),
      discountAccount: accountSummary(settings.discountAccount),
      expenseAccount: accountSummary(settings.expenseAccount),
      salaryAccount: accountSummary(settings.salaryAccount),
      costOfGoodsSoldAccount: accountSummary(settings.costOfGoodsSoldAccount),
    };
  }

  async seedSettingsFromSystemAccounts(tenantId: string) {
    await this.defaults.ensureSettingsDefaults(tenantId);
  }
}
