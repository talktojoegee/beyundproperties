import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@saas/database';
import { PaginatedResult } from '@saas/domain-property';
import {
  CreateAccountingJournalEntryInput,
  UpdateAccountingJournalEntryInput,
} from '@saas/validation';
import { AccountingDefaultsService } from './accounting-defaults.service';
import { AccountingSettingsService } from './accounting-settings.service';
import { validateBalancedLines } from './accounting-balances.util';

@Injectable()
export class AccountingJournalService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly defaults: AccountingDefaultsService,
    private readonly settings: AccountingSettingsService,
  ) {}

  async listAccounts(tenantId: string) {
    const rows = await this.prisma.accountingAccount.findMany({
      where: { tenantId, isActive: true },
      orderBy: [{ code: 'asc' }],
    });

    return rows.map((row) => ({
      id: row.id,
      code: row.code,
      name: row.name,
      type: row.type,
      description: row.description,
      isSystem: row.isSystem,
    }));
  }

  async list(
    tenantId: string,
    query: {
      page: number;
      limit: number;
      search?: string;
      dateFrom?: string;
      dateTo?: string;
      sourceType?: string;
      status?: string;
    },
  ): Promise<PaginatedResult<ReturnType<typeof this.toSummaryDto>>> {
    const entryDate = this.buildEntryDateFilter(query.dateFrom, query.dateTo);
    const where = {
      tenantId,
      ...(query.status ? { status: query.status as never } : {}),
      ...(query.sourceType ? { sourceType: query.sourceType as never } : {}),
      ...(entryDate ? { entryDate } : {}),
      ...(query.search
        ? {
            OR: [
              {
                entryNumber: {
                  contains: query.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                description: {
                  contains: query.search,
                  mode: 'insensitive' as const,
                },
              },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.accountingJournalEntry.count({ where }),
      this.prisma.accountingJournalEntry.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ entryDate: 'desc' }, { createdAt: 'desc' }],
        include: {
          lines: true,
        },
      }),
    ]);

    return {
      data: rows.map((row) => this.toSummaryDto(row)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async getById(tenantId: string, id: string) {
    const entry = await this.prisma.accountingJournalEntry.findFirst({
      where: { id, tenantId },
    });

    if (!entry) {
      throw new NotFoundException('Journal entry not found');
    }

    return this.toEntryDto(id);
  }

  async createManual(
    tenantId: string,
    membershipId: string | undefined,
    input: CreateAccountingJournalEntryInput,
  ) {
    this.assertBalancedLines(input.lines);
    await this.validateAccountIds(
      tenantId,
      input.lines.map((line) => line.accountId),
    );

    const status = input.status ?? 'draft';
    const entryNumber =
      status === 'posted'
        ? await this.nextEntryNumber(tenantId)
        : await this.nextDraftNumber(tenantId);

    const entry = await this.prisma.accountingJournalEntry.create({
      data: {
        tenantId,
        createdByMembershipId: membershipId ?? null,
        entryNumber,
        entryDate: new Date(input.entryDate),
        description: input.description.trim(),
        sourceType: 'manual',
        status,
        postedAt: status === 'posted' ? new Date() : null,
        lines: {
          create: input.lines.map((line, index) => ({
            tenantId,
            accountId: line.accountId,
            description: line.description?.trim() || null,
            debit: line.debit,
            credit: line.credit,
            sortOrder: index,
          })),
        },
      },
    });

    return this.toEntryDto(entry.id);
  }

  async updateManual(
    tenantId: string,
    id: string,
    input: UpdateAccountingJournalEntryInput,
  ) {
    const entry = await this.requireEditableEntry(tenantId, id);

    if (input.lines) {
      this.assertBalancedLines(input.lines);
      await this.validateAccountIds(
        tenantId,
        input.lines.map((line) => line.accountId),
      );
    }

    await this.prisma.$transaction(async (tx) => {
      if (input.lines) {
        await tx.accountingJournalEntryLine.deleteMany({
          where: { entryId: id, tenantId },
        });
        await tx.accountingJournalEntryLine.createMany({
          data: input.lines.map((line, index) => ({
            tenantId,
            entryId: id,
            accountId: line.accountId,
            description: line.description?.trim() || null,
            debit: line.debit,
            credit: line.credit,
            sortOrder: index,
          })),
        });
      }

      await tx.accountingJournalEntry.update({
        where: { id },
        data: {
          entryDate: input.entryDate ? new Date(input.entryDate) : undefined,
          description: input.description?.trim(),
        },
      });
    });

    return this.toEntryDto(id);
  }

  async postEntry(tenantId: string, id: string) {
    const entry = await this.requireEditableEntry(tenantId, id);
    const lines = await this.prisma.accountingJournalEntryLine.findMany({
      where: { entryId: id, tenantId },
    });

    this.assertBalancedLines(
      lines.map((line) => ({
        debit: Number(line.debit.toString()),
        credit: Number(line.credit.toString()),
      })),
    );

    const entryNumber = entry.entryNumber.startsWith('DRAFT-')
      ? await this.nextEntryNumber(tenantId)
      : entry.entryNumber;

    await this.prisma.accountingJournalEntry.update({
      where: { id },
      data: {
        entryNumber,
        status: 'posted',
        postedAt: new Date(),
      },
    });

    return this.toEntryDto(id);
  }

  async voidEntry(tenantId: string, id: string, reason: string) {
    const entry = await this.prisma.accountingJournalEntry.findFirst({
      where: { id, tenantId },
    });
    if (!entry) {
      throw new NotFoundException('Journal entry not found');
    }
    if (entry.status !== 'posted') {
      throw new BadRequestException('Only posted entries can be voided');
    }

    await this.prisma.accountingJournalEntry.update({
      where: { id },
      data: {
        status: 'voided',
        voidedAt: new Date(),
        voidReason: reason.trim(),
      },
    });

    return this.toEntryDto(id);
  }

  async postCrmInvoice(tenantId: string, invoiceId: string) {
    const existing = await this.prisma.accountingJournalEntry.findFirst({
      where: {
        tenantId,
        sourceType: 'crm_invoice',
        sourceId: invoiceId,
        status: 'posted',
      },
    });

    if (existing) {
      return this.toEntryDto(existing.id);
    }

    const invoice = await this.prisma.crmInvoice.findFirst({
      where: { id: invoiceId, tenantId, deletedAt: null },
    });

    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }

    if (invoice.status === 'draft') {
      throw new BadRequestException(
        'Draft invoices cannot be posted. Send the invoice first.',
      );
    }

    if (invoice.status === 'cancelled') {
      throw new BadRequestException('Cancelled invoices cannot be posted');
    }

    await this.defaults.ensureTenantDefaults(tenantId);

    const accounts = await this.settings.resolvePostingAccounts(tenantId);
    const totalAmount = Number(invoice.totalAmount.toString());
    const taxAmount = Number(invoice.taxAmount.toString());
    const discountAmount = Number(invoice.discountAmount.toString());
    const grossAmount = Number(invoice.amount.toString());
    const entryDate =
      invoice.invoiceDate ?? invoice.issuedAt ?? invoice.createdAt;
    const entryNumber = await this.nextEntryNumber(tenantId);

    const lines: Array<{
      accountId: string;
      description: string;
      debit: number;
      credit: number;
      sortOrder: number;
    }> = [
      {
        accountId: accounts.ar.id,
        description: `Invoice ${invoice.invoiceNumber}`,
        debit: totalAmount,
        credit: 0,
        sortOrder: 0,
      },
      {
        accountId: accounts.revenue.id,
        description: `Revenue — ${invoice.invoiceNumber}`,
        debit: 0,
        credit: grossAmount,
        sortOrder: 1,
      },
    ];

    let sortOrder = 2;
    if (discountAmount > 0 && accounts.discount) {
      lines.push({
        accountId: accounts.discount.id,
        description: `Discount — ${invoice.invoiceNumber}`,
        debit: discountAmount,
        credit: 0,
        sortOrder,
      });
      sortOrder += 1;
    }

    if (taxAmount > 0) {
      lines.push({
        accountId: accounts.vat.id,
        description: `VAT — ${invoice.invoiceNumber}`,
        debit: 0,
        credit: taxAmount,
        sortOrder,
      });
    }

    const entry = await this.prisma.accountingJournalEntry.create({
      data: {
        tenantId,
        entryNumber,
        entryDate,
        description: `CRM invoice ${invoice.invoiceNumber}`,
        sourceType: 'crm_invoice',
        sourceId: invoiceId,
        status: 'posted',
        postedAt: new Date(),
        lines: {
          create: lines.map((line) => ({
            tenantId,
            accountId: line.accountId,
            description: line.description,
            debit: line.debit,
            credit: line.credit,
            sortOrder: line.sortOrder,
          })),
        },
      },
    });

    return this.toEntryDto(entry.id);
  }

  async postCrmPayment(tenantId: string, paymentId: string) {
    const existing = await this.prisma.accountingJournalEntry.findFirst({
      where: {
        tenantId,
        sourceType: 'crm_payment',
        sourceId: paymentId,
        status: 'posted',
      },
    });

    if (existing) {
      return this.toEntryDto(existing.id);
    }

    const payment = await this.prisma.crmPayment.findFirst({
      where: { id: paymentId, tenantId },
      include: { invoice: true },
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    if (payment.status !== 'completed') {
      throw new BadRequestException(
        'Only completed payments can be posted to the ledger',
      );
    }

    await this.defaults.ensureTenantDefaults(tenantId);

    const accounts = await this.settings.resolvePostingAccounts(tenantId);
    const amount = Number(payment.amount.toString());
    const entryDate = payment.paidAt ?? payment.createdAt;
    const entryNumber = await this.nextEntryNumber(tenantId);
    const invoiceRef =
      payment.invoice?.invoiceNumber ?? payment.reference ?? payment.id;

    const entry = await this.prisma.accountingJournalEntry.create({
      data: {
        tenantId,
        entryNumber,
        entryDate,
        description: `CRM payment ${invoiceRef}`,
        sourceType: 'crm_payment',
        sourceId: paymentId,
        status: 'posted',
        postedAt: new Date(),
        lines: {
          create: [
            {
              tenantId,
              accountId: accounts.cash.id,
              description: `Receipt — ${invoiceRef}`,
              debit: amount,
              credit: 0,
              sortOrder: 0,
            },
            {
              tenantId,
              accountId: accounts.ar.id,
              description: `Payment applied — ${invoiceRef}`,
              debit: 0,
              credit: amount,
              sortOrder: 1,
            },
          ],
        },
      },
    });

    return this.toEntryDto(entry.id);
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

  private toSummaryDto(row: {
    id: string;
    entryNumber: string;
    entryDate: Date;
    description: string;
    sourceType: string | null;
    sourceId: string | null;
    status: string;
    postedAt: Date | null;
    lines: Array<{
      debit: { toString(): string };
      credit: { toString(): string };
    }>;
  }) {
    const totalDebit = row.lines.reduce(
      (sum, line) => sum + Number(line.debit.toString()),
      0,
    );
    const totalCredit = row.lines.reduce(
      (sum, line) => sum + Number(line.credit.toString()),
      0,
    );

    return {
      id: row.id,
      entryNumber: row.entryNumber,
      entryDate: row.entryDate.toISOString().slice(0, 10),
      description: row.description,
      sourceType: row.sourceType,
      sourceId: row.sourceId,
      status: row.status,
      postedAt: row.postedAt?.toISOString() ?? null,
      totalDebit: totalDebit.toFixed(2),
      totalCredit: totalCredit.toFixed(2),
    };
  }

  private async nextDraftNumber(tenantId: string) {
    const count = await this.prisma.accountingJournalEntry.count({
      where: { tenantId, status: 'draft' },
    });
    return `DRAFT-${String(count + 1).padStart(5, '0')}`;
  }

  private async nextEntryNumber(tenantId: string) {
    const count = await this.prisma.accountingJournalEntry.count({
      where: { tenantId },
    });
    return `JE-${String(count + 1).padStart(5, '0')}`;
  }

  private async toEntryDto(entryId: string) {
    const entry = await this.prisma.accountingJournalEntry.findUniqueOrThrow({
      where: { id: entryId },
      include: {
        lines: {
          orderBy: { sortOrder: 'asc' },
          include: { account: true },
        },
      },
    });

    return {
      id: entry.id,
      entryNumber: entry.entryNumber,
      entryDate: entry.entryDate.toISOString().slice(0, 10),
      description: entry.description,
      sourceType: entry.sourceType,
      sourceId: entry.sourceId,
      status: entry.status,
      postedAt: entry.postedAt?.toISOString() ?? null,
      voidedAt: entry.voidedAt?.toISOString() ?? null,
      voidReason: entry.voidReason,
      lines: entry.lines.map((line) => ({
        id: line.id,
        accountId: line.accountId,
        accountCode: line.account.code,
        accountName: line.account.name,
        description: line.description,
        debit: line.debit.toString(),
        credit: line.credit.toString(),
      })),
    };
  }

  private assertBalancedLines(lines: Array<{ debit: number; credit: number }>) {
    try {
      validateBalancedLines(lines);
    } catch (error) {
      throw new BadRequestException(
        error instanceof Error ? error.message : 'Invalid journal lines',
      );
    }
  }

  private async validateAccountIds(tenantId: string, accountIds: string[]) {
    const uniqueIds = [...new Set(accountIds)];
    const count = await this.prisma.accountingAccount.count({
      where: { tenantId, id: { in: uniqueIds }, isActive: true },
    });
    if (count !== uniqueIds.length) {
      throw new BadRequestException('One or more accounts are invalid');
    }
  }

  private async requireEditableEntry(tenantId: string, id: string) {
    const entry = await this.prisma.accountingJournalEntry.findFirst({
      where: { id, tenantId },
    });
    if (!entry) {
      throw new NotFoundException('Journal entry not found');
    }
    if (entry.status !== 'draft') {
      throw new BadRequestException('Only draft entries can be edited');
    }
    if (entry.sourceType && entry.sourceType !== 'manual') {
      throw new BadRequestException(
        'System-generated entries cannot be edited',
      );
    }
    return entry;
  }
}
