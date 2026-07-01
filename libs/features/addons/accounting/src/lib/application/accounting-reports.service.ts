import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@saas/database';
import { formatMoney } from './accounting-balances.util';
import { AccountingAccountsService } from './accounting-accounts.service';

@Injectable()
export class AccountingReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accounts: AccountingAccountsService,
  ) {}

  async getOverview(tenantId: string) {
    const balances = await this.accounts.getBalanceMap(tenantId);
    const assets = balances
      .filter((row) => row.type === 'asset')
      .reduce((sum, row) => sum + row.balance, 0);
    const liabilities = balances
      .filter((row) => row.type === 'liability')
      .reduce((sum, row) => sum + row.balance, 0);
    const equity = balances
      .filter((row) => row.type === 'equity')
      .reduce((sum, row) => sum + row.balance, 0);
    const revenue = balances
      .filter((row) => row.type === 'revenue')
      .reduce((sum, row) => sum + row.balance, 0);
    const expenses = balances
      .filter((row) => row.type === 'expense')
      .reduce((sum, row) => sum + row.balance, 0);

    const [postedEntries, draftEntries, unmatchedBank] = await Promise.all([
      this.prisma.accountingJournalEntry.count({
        where: { tenantId, status: 'posted' },
      }),
      this.prisma.accountingJournalEntry.count({
        where: { tenantId, status: 'draft' },
      }),
      this.prisma.accountingBankTransaction.count({
        where: { tenantId, status: 'unmatched' },
      }),
    ]);

    return {
      totalAssets: formatMoney(assets),
      totalLiabilities: formatMoney(liabilities),
      totalEquity: formatMoney(equity),
      netIncome: formatMoney(revenue - expenses),
      postedEntries,
      draftEntries,
      unmatchedBankTransactions: unmatchedBank,
    };
  }

  async getTrialBalance(tenantId: string, asOf?: string) {
    const rows = await this.getPostedLinesByDate(tenantId, undefined, asOf);
    const grouped = this.groupLinesByAccount(rows);

    return {
      asOf: asOf ?? new Date().toISOString().slice(0, 10),
      rows: grouped.map((row) => ({
        accountId: row.accountId,
        code: row.code,
        name: row.name,
        type: row.type,
        debit: formatMoney(row.totalDebit),
        credit: formatMoney(row.totalCredit),
      })),
      totals: {
        debit: formatMoney(
          grouped.reduce((sum, row) => sum + row.totalDebit, 0),
        ),
        credit: formatMoney(
          grouped.reduce((sum, row) => sum + row.totalCredit, 0),
        ),
      },
    };
  }

  async getGeneralLedger(
    tenantId: string,
    query: { accountId?: string; dateFrom?: string; dateTo?: string },
  ) {
    const lines = await this.prisma.accountingJournalEntryLine.findMany({
      where: {
        tenantId,
        ...(query.accountId ? { accountId: query.accountId } : {}),
        entry: {
          status: 'posted',
          ...(this.buildEntryDateFilter(query.dateFrom, query.dateTo)
            ? {
                entryDate: this.buildEntryDateFilter(
                  query.dateFrom,
                  query.dateTo,
                ),
              }
            : {}),
        },
      },
      orderBy: [{ entry: { entryDate: 'asc' } }, { sortOrder: 'asc' }],
      include: {
        account: true,
        entry: true,
      },
    });

    let running = 0;
    return {
      rows: lines.map((line) => {
        const debit = Number(line.debit.toString());
        const credit = Number(line.credit.toString());
        const delta =
          line.account.type === 'asset' || line.account.type === 'expense'
            ? debit - credit
            : credit - debit;
        running += delta;

        return {
          id: line.id,
          entryId: line.entryId,
          entryNumber: line.entry.entryNumber,
          entryDate: line.entry.entryDate.toISOString().slice(0, 10),
          accountCode: line.account.code,
          accountName: line.account.name,
          description: line.description ?? line.entry.description,
          debit: line.debit.toString(),
          credit: line.credit.toString(),
          runningBalance: formatMoney(running),
        };
      }),
    };
  }

  async getProfitAndLoss(
    tenantId: string,
    query: { dateFrom?: string; dateTo?: string },
  ) {
    const rows = await this.getPostedLinesByDate(
      tenantId,
      query.dateFrom,
      query.dateTo,
    );
    const grouped = this.groupLinesByAccount(rows).filter(
      (row) => row.type === 'revenue' || row.type === 'expense',
    );

    const revenue = grouped
      .filter((row) => row.type === 'revenue')
      .map((row) => ({
        accountId: row.accountId,
        code: row.code,
        name: row.name,
        amount: formatMoney(row.totalCredit - row.totalDebit),
      }));
    const expenses = grouped
      .filter((row) => row.type === 'expense')
      .map((row) => ({
        accountId: row.accountId,
        code: row.code,
        name: row.name,
        amount: formatMoney(row.totalDebit - row.totalCredit),
      }));

    const totalRevenue = revenue.reduce(
      (sum, row) => sum + Number(row.amount),
      0,
    );
    const totalExpenses = expenses.reduce(
      (sum, row) => sum + Number(row.amount),
      0,
    );

    return {
      dateFrom: query.dateFrom ?? null,
      dateTo: query.dateTo ?? null,
      revenue,
      expenses,
      totalRevenue: formatMoney(totalRevenue),
      totalExpenses: formatMoney(totalExpenses),
      netIncome: formatMoney(totalRevenue - totalExpenses),
    };
  }

  async getBalanceSheet(tenantId: string, asOf?: string) {
    const rows = await this.getPostedLinesByDate(tenantId, undefined, asOf);
    const grouped = this.groupLinesByAccount(rows);

    const section = (type: string) =>
      grouped
        .filter((row) => row.type === type)
        .map((row) => ({
          accountId: row.accountId,
          code: row.code,
          name: row.name,
          balance: formatMoney(
            type === 'asset'
              ? row.totalDebit - row.totalCredit
              : row.totalCredit - row.totalDebit,
          ),
        }));

    const assets = section('asset');
    const liabilities = section('liability');
    const equity = section('equity');
    const totalAssets = assets.reduce(
      (sum, row) => sum + Number(row.balance),
      0,
    );
    const totalLiabilities = liabilities.reduce(
      (sum, row) => sum + Number(row.balance),
      0,
    );
    const totalEquity = equity.reduce(
      (sum, row) => sum + Number(row.balance),
      0,
    );

    return {
      asOf: asOf ?? new Date().toISOString().slice(0, 10),
      assets,
      liabilities,
      equity,
      totalAssets: formatMoney(totalAssets),
      totalLiabilities: formatMoney(totalLiabilities),
      totalEquity: formatMoney(totalEquity),
      totalLiabilitiesAndEquity: formatMoney(totalLiabilities + totalEquity),
    };
  }

  private async getPostedLinesByDate(
    tenantId: string,
    dateFrom?: string,
    dateTo?: string,
  ) {
    return this.prisma.accountingJournalEntryLine.findMany({
      where: {
        tenantId,
        entry: {
          status: 'posted',
          ...(this.buildEntryDateFilter(dateFrom, dateTo)
            ? { entryDate: this.buildEntryDateFilter(dateFrom, dateTo) }
            : {}),
        },
      },
      include: { account: true },
    });
  }

  private groupLinesByAccount(
    lines: Array<{
      accountId: string;
      debit: { toString(): string };
      credit: { toString(): string };
      account: { code: string; name: string; type: string };
    }>,
  ) {
    const map = new Map<
      string,
      {
        accountId: string;
        code: string;
        name: string;
        type: string;
        totalDebit: number;
        totalCredit: number;
      }
    >();

    for (const line of lines) {
      const current = map.get(line.accountId) ?? {
        accountId: line.accountId,
        code: line.account.code,
        name: line.account.name,
        type: line.account.type,
        totalDebit: 0,
        totalCredit: 0,
      };
      current.totalDebit += Number(line.debit.toString());
      current.totalCredit += Number(line.credit.toString());
      map.set(line.accountId, current);
    }

    return [...map.values()].sort((a, b) => a.code.localeCompare(b.code));
  }

  private buildEntryDateFilter(dateFrom?: string, dateTo?: string) {
    if (!dateFrom && !dateTo) {
      return undefined;
    }

    const filter: { gte?: Date; lte?: Date } = {};
    if (dateFrom) {
      filter.gte = new Date(`${dateFrom}T00:00:00.000Z`);
    }
    if (dateTo) {
      filter.lte = new Date(`${dateTo}T23:59:59.999Z`);
    }
    return filter;
  }
}
