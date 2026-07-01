import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@saas/database';
import {
  CreateAccountingAccountInput,
  UpdateAccountingAccountInput,
} from '@saas/validation';
import { computeAccountBalance, formatMoney } from './accounting-balances.util';

@Injectable()
export class AccountingAccountsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(tenantId: string, includeInactive = false) {
    const accounts = await this.prisma.accountingAccount.findMany({
      where: {
        tenantId,
        ...(includeInactive ? {} : { isActive: true }),
      },
      orderBy: [{ code: 'asc' }],
    });

    const balances = await this.computeBalancesForAccounts(
      tenantId,
      accounts.map((account) => account.id),
    );

    return accounts.map((account) => {
      const totals = balances.get(account.id) ?? { debit: 0, credit: 0 };
      const balance = computeAccountBalance(
        account.type,
        totals.debit,
        totals.credit,
      );

      return {
        id: account.id,
        code: account.code,
        name: account.name,
        type: account.type,
        description: account.description,
        isSystem: account.isSystem,
        isActive: account.isActive,
        totalDebit: formatMoney(totals.debit),
        totalCredit: formatMoney(totals.credit),
        balance: formatMoney(balance),
      };
    });
  }

  async getById(tenantId: string, id: string) {
    const account = await this.requireAccount(tenantId, id);
    const balances = await this.computeBalancesForAccounts(tenantId, [id]);
    const totals = balances.get(id) ?? { debit: 0, credit: 0 };
    const balance = computeAccountBalance(
      account.type,
      totals.debit,
      totals.credit,
    );

    const recentLines = await this.prisma.accountingJournalEntryLine.findMany({
      where: {
        tenantId,
        accountId: id,
        entry: { status: 'posted' },
      },
      orderBy: [{ createdAt: 'desc' }],
      take: 20,
      include: { entry: true },
    });

    return {
      id: account.id,
      code: account.code,
      name: account.name,
      type: account.type,
      description: account.description,
      isSystem: account.isSystem,
      isActive: account.isActive,
      totalDebit: formatMoney(totals.debit),
      totalCredit: formatMoney(totals.credit),
      balance: formatMoney(balance),
      recentActivity: recentLines.map((line) => ({
        id: line.id,
        entryId: line.entryId,
        entryNumber: line.entry.entryNumber,
        entryDate: line.entry.entryDate.toISOString().slice(0, 10),
        description: line.description ?? line.entry.description,
        debit: line.debit.toString(),
        credit: line.credit.toString(),
      })),
    };
  }

  async create(tenantId: string, input: CreateAccountingAccountInput) {
    const code = input.code.trim();
    const existing = await this.prisma.accountingAccount.findFirst({
      where: { tenantId, code },
    });
    if (existing) {
      throw new BadRequestException('Account code already exists');
    }

    const created = await this.prisma.accountingAccount.create({
      data: {
        tenantId,
        code,
        name: input.name.trim(),
        type: input.type,
        description: input.description?.trim() || null,
        isSystem: false,
      },
    });

    return {
      id: created.id,
      code: created.code,
      name: created.name,
      type: created.type,
      description: created.description,
      isSystem: created.isSystem,
      isActive: created.isActive,
      totalDebit: '0.00',
      totalCredit: '0.00',
      balance: '0.00',
    };
  }

  async update(
    tenantId: string,
    id: string,
    input: UpdateAccountingAccountInput,
  ) {
    const account = await this.requireAccount(tenantId, id);

    if (account.isSystem && (input.code || input.type)) {
      throw new BadRequestException(
        'System account code and type cannot be changed',
      );
    }

    if (input.code && input.code.trim() !== account.code) {
      const duplicate = await this.prisma.accountingAccount.findFirst({
        where: { tenantId, code: input.code.trim(), id: { not: id } },
      });
      if (duplicate) {
        throw new BadRequestException('Account code already exists');
      }
    }

    const updated = await this.prisma.accountingAccount.update({
      where: { id },
      data: {
        code: input.code?.trim(),
        name: input.name?.trim(),
        type: input.type,
        description:
          input.description === undefined
            ? undefined
            : input.description?.trim() || null,
        isActive: input.isActive,
      },
    });

    return {
      id: updated.id,
      code: updated.code,
      name: updated.name,
      type: updated.type,
      description: updated.description,
      isSystem: updated.isSystem,
      isActive: updated.isActive,
    };
  }

  async computeBalancesForAccounts(tenantId: string, accountIds: string[]) {
    if (!accountIds.length) {
      return new Map<string, { debit: number; credit: number }>();
    }

    const lines = await this.prisma.accountingJournalEntryLine.findMany({
      where: {
        tenantId,
        accountId: { in: accountIds },
        entry: { status: 'posted' },
      },
      select: { accountId: true, debit: true, credit: true },
    });

    const balances = new Map<string, { debit: number; credit: number }>();
    for (const line of lines) {
      const current = balances.get(line.accountId) ?? { debit: 0, credit: 0 };
      current.debit += Number(line.debit.toString());
      current.credit += Number(line.credit.toString());
      balances.set(line.accountId, current);
    }

    return balances;
  }

  async getBalanceMap(tenantId: string) {
    const accounts = await this.prisma.accountingAccount.findMany({
      where: { tenantId, isActive: true },
      orderBy: [{ code: 'asc' }],
    });
    const balances = await this.computeBalancesForAccounts(
      tenantId,
      accounts.map((account) => account.id),
    );

    return accounts.map((account) => {
      const totals = balances.get(account.id) ?? { debit: 0, credit: 0 };
      return {
        accountId: account.id,
        code: account.code,
        name: account.name,
        type: account.type,
        totalDebit: totals.debit,
        totalCredit: totals.credit,
        balance: computeAccountBalance(
          account.type,
          totals.debit,
          totals.credit,
        ),
      };
    });
  }

  private async requireAccount(tenantId: string, id: string) {
    const account = await this.prisma.accountingAccount.findFirst({
      where: { id, tenantId },
    });
    if (!account) {
      throw new NotFoundException('Account not found');
    }
    return account;
  }
}
