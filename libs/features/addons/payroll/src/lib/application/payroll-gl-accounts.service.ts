import { Injectable } from '@nestjs/common';
import {
  formatPayrollGlAccountLabel,
  PAYROLL_DEFAULT_GL_ACCOUNTS,
} from '@saas/constants';
import { PrismaService } from '@saas/database';

@Injectable()
export class PayrollGlAccountsService {
  constructor(private readonly prisma: PrismaService) {}

  async ensureDefaults(tenantId: string) {
    for (const account of PAYROLL_DEFAULT_GL_ACCOUNTS) {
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
          isActive: true,
        },
      });
    }
  }

  async defaultSettingsLabels(tenantId: string) {
    await this.ensureDefaults(tenantId);

    const accounts = await this.prisma.accountingAccount.findMany({
      where: {
        tenantId,
        code: { in: PAYROLL_DEFAULT_GL_ACCOUNTS.map((account) => account.code) },
      },
      select: { code: true, name: true },
    });
    const byCode = new Map(accounts.map((account) => [account.code, account]));

    return Object.fromEntries(
      PAYROLL_DEFAULT_GL_ACCOUNTS.map((account) => {
        const row = byCode.get(account.code);
        return [
          account.settingsKey,
          formatPayrollGlAccountLabel(
            row?.code ?? account.code,
            row?.name ?? account.name,
          ),
        ];
      }),
    ) as Record<
      (typeof PAYROLL_DEFAULT_GL_ACCOUNTS)[number]['settingsKey'],
      string
    >;
  }

  async listAccounts(tenantId: string) {
    await this.ensureDefaults(tenantId);

    const accounts = await this.prisma.accountingAccount.findMany({
      where: { tenantId, isActive: true },
      orderBy: [{ code: 'asc' }],
      select: {
        id: true,
        code: true,
        name: true,
        type: true,
      },
    });

    return accounts.map((account) => ({
      id: account.id,
      code: account.code,
      name: account.name,
      type: account.type,
      label: formatPayrollGlAccountLabel(account.code, account.name),
    }));
  }
}
