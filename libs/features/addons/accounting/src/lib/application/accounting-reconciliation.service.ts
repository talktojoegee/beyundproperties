import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@saas/database';
import { PaginatedResult } from '@saas/domain-property';
import {
  CreateAccountingBankAccountInput,
  CreateAccountingBankTransactionInput,
} from '@saas/validation';
import { formatMoney } from './accounting-balances.util';

@Injectable()
export class AccountingReconciliationService {
  constructor(private readonly prisma: PrismaService) {}

  async listBankAccounts(tenantId: string) {
    const rows = await this.prisma.accountingBankAccount.findMany({
      where: { tenantId, isActive: true },
      include: { glAccount: true },
      orderBy: [{ name: 'asc' }],
    });

    const summaries = await Promise.all(
      rows.map((row) => this.getSummary(tenantId, row.id)),
    );

    return summaries;
  }

  async createBankAccount(
    tenantId: string,
    input: CreateAccountingBankAccountInput,
  ) {
    const glAccount = await this.prisma.accountingAccount.findFirst({
      where: { id: input.glAccountId, tenantId, isActive: true },
    });
    if (!glAccount) {
      throw new BadRequestException('GL account not found');
    }
    if (glAccount.type !== 'asset') {
      throw new BadRequestException(
        'Bank account must link to an asset account',
      );
    }

    const created = await this.prisma.accountingBankAccount.create({
      data: {
        tenantId,
        glAccountId: input.glAccountId,
        name: input.name.trim(),
        accountNumber: input.accountNumber?.trim() || null,
        openingBalance: input.openingBalance ?? 0,
      },
      include: { glAccount: true },
    });

    return this.toBankAccountDto(created);
  }

  async listTransactions(
    tenantId: string,
    query: {
      page: number;
      limit: number;
      bankAccountId: string;
      status?: string;
    },
  ): Promise<PaginatedResult<ReturnType<typeof this.toTransactionDto>>> {
    const where = {
      tenantId,
      bankAccountId: query.bankAccountId,
      ...(query.status ? { status: query.status as never } : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.accountingBankTransaction.count({ where }),
      this.prisma.accountingBankTransaction.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ transactionDate: 'desc' }, { createdAt: 'desc' }],
        include: {
          matchedEntryLine: {
            include: { entry: true, account: true },
          },
        },
      }),
    ]);

    return {
      data: rows.map((row) => this.toTransactionDto(row)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async createTransaction(
    tenantId: string,
    input: CreateAccountingBankTransactionInput,
  ) {
    await this.requireBankAccount(tenantId, input.bankAccountId);

    const created = await this.prisma.accountingBankTransaction.create({
      data: {
        tenantId,
        bankAccountId: input.bankAccountId,
        transactionDate: new Date(input.transactionDate),
        description: input.description.trim(),
        reference: input.reference?.trim() || null,
        type: input.type,
        amount: input.amount,
        status: 'unmatched',
      },
    });

    return this.toTransactionDto(created);
  }

  async matchTransaction(
    tenantId: string,
    transactionId: string,
    journalEntryLineId: string,
  ) {
    const transaction = await this.requireTransaction(tenantId, transactionId);
    if (transaction.status === 'matched') {
      throw new BadRequestException('Transaction is already matched');
    }

    const line = await this.prisma.accountingJournalEntryLine.findFirst({
      where: {
        id: journalEntryLineId,
        tenantId,
        entry: { status: 'posted' },
      },
      include: { entry: true, account: true },
    });
    if (!line) {
      throw new NotFoundException('Journal line not found');
    }

    const bankAccount = await this.requireBankAccount(
      tenantId,
      transaction.bankAccountId,
    );
    if (line.accountId !== bankAccount.glAccountId) {
      throw new BadRequestException(
        'Journal line must be on the linked GL cash account',
      );
    }

    const lineAmount =
      Number(line.debit.toString()) || Number(line.credit.toString());
    if (Math.abs(lineAmount - Number(transaction.amount.toString())) > 0.01) {
      throw new BadRequestException('Amounts do not match');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.accountingJournalEntryLine.update({
        where: { id: journalEntryLineId },
        data: { reconciledAt: new Date() },
      });

      await tx.accountingBankTransaction.update({
        where: { id: transactionId },
        data: {
          status: 'matched',
          matchedEntryLineId: journalEntryLineId,
        },
      });
    });

    const updated =
      await this.prisma.accountingBankTransaction.findUniqueOrThrow({
        where: { id: transactionId },
        include: {
          matchedEntryLine: {
            include: { entry: true, account: true },
          },
        },
      });

    return this.toTransactionDto(updated);
  }

  async unmatchTransaction(tenantId: string, transactionId: string) {
    const transaction = await this.requireTransaction(tenantId, transactionId);
    if (!transaction.matchedEntryLineId) {
      throw new BadRequestException('Transaction is not matched');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.accountingJournalEntryLine.update({
        where: { id: transaction.matchedEntryLineId! },
        data: { reconciledAt: null },
      });

      await tx.accountingBankTransaction.update({
        where: { id: transactionId },
        data: {
          status: 'unmatched',
          matchedEntryLineId: null,
        },
      });
    });

    const updated =
      await this.prisma.accountingBankTransaction.findUniqueOrThrow({
        where: { id: transactionId },
        include: {
          matchedEntryLine: {
            include: { entry: true, account: true },
          },
        },
      });

    return this.toTransactionDto(updated);
  }

  async getSummary(tenantId: string, bankAccountId: string) {
    const bankAccount = await this.requireBankAccount(tenantId, bankAccountId);

    const [unmatchedCount, bookLines] = await Promise.all([
      this.prisma.accountingBankTransaction.count({
        where: { tenantId, bankAccountId, status: 'unmatched' },
      }),
      this.prisma.accountingJournalEntryLine.findMany({
        where: {
          tenantId,
          accountId: bankAccount.glAccountId,
          entry: { status: 'posted' },
          reconciledAt: null,
        },
        include: { entry: true },
      }),
    ]);

    const bankBalance =
      Number(bankAccount.openingBalance.toString()) +
      (
        await this.prisma.accountingBankTransaction.findMany({
          where: { tenantId, bankAccountId, status: { not: 'excluded' } },
        })
      ).reduce((sum, row) => {
        const amount = Number(row.amount.toString());
        return sum + (row.type === 'deposit' ? amount : -amount);
      }, 0);

    const bookBalance = bookLines.reduce((sum, line) => {
      const debit = Number(line.debit.toString());
      const credit = Number(line.credit.toString());
      return sum + debit - credit;
    }, Number(bankAccount.openingBalance.toString()));

    return {
      ...this.toBankAccountDto(bankAccount),
      unmatchedTransactions: unmatchedCount,
      unreconciledBookLines: bookLines.length,
      bankBalance: formatMoney(bankBalance),
      bookBalance: formatMoney(bookBalance),
      difference: formatMoney(bankBalance - bookBalance),
    };
  }

  async getUnreconciledLines(tenantId: string, bankAccountId: string) {
    const bankAccount = await this.requireBankAccount(tenantId, bankAccountId);
    const lines = await this.prisma.accountingJournalEntryLine.findMany({
      where: {
        tenantId,
        accountId: bankAccount.glAccountId,
        entry: { status: 'posted' },
        reconciledAt: null,
      },
      orderBy: [{ entry: { entryDate: 'desc' } }],
      include: { entry: true, account: true },
    });

    return lines.map((line) => ({
      id: line.id,
      entryId: line.entryId,
      entryNumber: line.entry.entryNumber,
      entryDate: line.entry.entryDate.toISOString().slice(0, 10),
      description: line.description ?? line.entry.description,
      debit: line.debit.toString(),
      credit: line.credit.toString(),
      amount: (
        Number(line.debit.toString()) || Number(line.credit.toString())
      ).toFixed(2),
    }));
  }

  private async requireBankAccount(tenantId: string, id: string) {
    const row = await this.prisma.accountingBankAccount.findFirst({
      where: { id, tenantId, isActive: true },
      include: { glAccount: true },
    });
    if (!row) {
      throw new NotFoundException('Bank account not found');
    }
    return row;
  }

  private async requireTransaction(tenantId: string, id: string) {
    const row = await this.prisma.accountingBankTransaction.findFirst({
      where: { id, tenantId },
    });
    if (!row) {
      throw new NotFoundException('Bank transaction not found');
    }
    return row;
  }

  private toBankAccountDto(row: {
    id: string;
    name: string;
    accountNumber: string | null;
    currency: string;
    openingBalance: { toString(): string };
    glAccount: { id: string; code: string; name: string };
  }) {
    return {
      id: row.id,
      name: row.name,
      accountNumber: row.accountNumber,
      currency: row.currency,
      openingBalance: row.openingBalance.toString(),
      glAccountId: row.glAccount.id,
      glAccountCode: row.glAccount.code,
      glAccountName: row.glAccount.name,
    };
  }

  private toTransactionDto(row: {
    id: string;
    bankAccountId: string;
    transactionDate: Date;
    description: string;
    reference: string | null;
    type: string;
    amount: { toString(): string };
    status: string;
    matchedEntryLine?: {
      id: string;
      entry: { entryNumber: string };
    } | null;
  }) {
    return {
      id: row.id,
      bankAccountId: row.bankAccountId,
      transactionDate: row.transactionDate.toISOString().slice(0, 10),
      description: row.description,
      reference: row.reference,
      type: row.type,
      amount: row.amount.toString(),
      status: row.status,
      matchedEntryLineId: row.matchedEntryLine?.id ?? null,
      matchedEntryNumber: row.matchedEntryLine?.entry.entryNumber ?? null,
    };
  }
}
