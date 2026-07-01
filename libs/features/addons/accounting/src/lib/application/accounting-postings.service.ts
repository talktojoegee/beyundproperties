import { Injectable } from '@nestjs/common';
import { PrismaService } from '@saas/database';
import { PaginatedResult } from '@saas/domain-property';

export type PendingPostingSourceType = 'crm_invoice' | 'crm_payment';

@Injectable()
export class AccountingPostingsService {
  constructor(private readonly prisma: PrismaService) {}

  async listPending(
    tenantId: string,
    query: {
      page: number;
      limit: number;
      sourceType?: PendingPostingSourceType;
      search?: string;
    },
  ): Promise<
    PaginatedResult<{
      id: string;
      sourceType: PendingPostingSourceType;
      reference: string;
      description: string;
      customerName: string | null;
      amount: string;
      transactionDate: string;
      status: string;
      invoiceId: string | null;
      invoiceNumber: string | null;
    }>
  > {
    const postedInvoiceIds = await this.getPostedSourceIds(
      tenantId,
      'crm_invoice',
    );
    const postedPaymentIds = await this.getPostedSourceIds(
      tenantId,
      'crm_payment',
    );
    const search = query.search?.trim().toLowerCase();

    const items: Array<{
      id: string;
      sourceType: PendingPostingSourceType;
      reference: string;
      description: string;
      customerName: string | null;
      amount: string;
      transactionDate: Date;
      status: string;
      invoiceId: string | null;
      invoiceNumber: string | null;
    }> = [];

    if (query.sourceType !== 'crm_payment') {
      const invoices = await this.prisma.crmInvoice.findMany({
        where: {
          tenantId,
          deletedAt: null,
          status: { notIn: ['draft', 'cancelled'] },
          id: { notIn: postedInvoiceIds },
        },
        include: {
          contact: true,
          lead: true,
        },
        orderBy: [{ invoiceDate: 'desc' }, { createdAt: 'desc' }],
      });

      for (const invoice of invoices) {
        const customerName = invoice.contact
          ? `${invoice.contact.firstName} ${invoice.contact.lastName}`.trim()
          : (invoice.lead?.title ?? null);
        const reference = invoice.invoiceNumber;
        const description = invoice.title;

        if (
          search &&
          ![
            reference,
            description,
            customerName ?? '',
            invoice.contact?.company ?? '',
          ]
            .join(' ')
            .toLowerCase()
            .includes(search)
        ) {
          continue;
        }

        items.push({
          id: invoice.id,
          sourceType: 'crm_invoice',
          reference,
          description,
          customerName,
          amount: invoice.totalAmount.toString(),
          transactionDate:
            invoice.invoiceDate ?? invoice.issuedAt ?? invoice.createdAt,
          status: invoice.status,
          invoiceId: invoice.id,
          invoiceNumber: invoice.invoiceNumber,
        });
      }
    }

    if (query.sourceType !== 'crm_invoice') {
      const payments = await this.prisma.crmPayment.findMany({
        where: {
          tenantId,
          status: 'completed',
          id: { notIn: postedPaymentIds },
        },
        include: {
          invoice: true,
          contact: true,
          lead: true,
        },
        orderBy: [{ paidAt: 'desc' }, { createdAt: 'desc' }],
      });

      for (const payment of payments) {
        const customerName = payment.contact
          ? `${payment.contact.firstName} ${payment.contact.lastName}`.trim()
          : (payment.lead?.title ?? null);
        const reference =
          payment.reference ?? payment.invoice?.invoiceNumber ?? payment.id;
        const description = payment.invoice
          ? `Payment for ${payment.invoice.invoiceNumber}`
          : 'CRM payment';

        if (
          search &&
          ![
            reference,
            description,
            customerName ?? '',
            payment.invoice?.invoiceNumber ?? '',
          ]
            .join(' ')
            .toLowerCase()
            .includes(search)
        ) {
          continue;
        }

        items.push({
          id: payment.id,
          sourceType: 'crm_payment',
          reference,
          description,
          customerName,
          amount: payment.amount.toString(),
          transactionDate: payment.paidAt ?? payment.createdAt,
          status: payment.status,
          invoiceId: payment.invoiceId,
          invoiceNumber: payment.invoice?.invoiceNumber ?? null,
        });
      }
    }

    items.sort(
      (left, right) =>
        right.transactionDate.getTime() - left.transactionDate.getTime(),
    );

    const total = items.length;
    const start = (query.page - 1) * query.limit;
    const data = items.slice(start, start + query.limit).map((item) => ({
      ...item,
      transactionDate: item.transactionDate.toISOString().slice(0, 10),
    }));

    return {
      data,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async getPendingSummary(tenantId: string) {
    const [invoiceCount, paymentCount] = await Promise.all([
      this.countPendingInvoices(tenantId),
      this.countPendingPayments(tenantId),
    ]);

    return {
      invoiceCount,
      paymentCount,
      totalCount: invoiceCount + paymentCount,
    };
  }

  private async countPendingInvoices(tenantId: string) {
    const postedIds = await this.getPostedSourceIds(tenantId, 'crm_invoice');
    return this.prisma.crmInvoice.count({
      where: {
        tenantId,
        deletedAt: null,
        status: { notIn: ['draft', 'cancelled'] },
        id: { notIn: postedIds },
      },
    });
  }

  private async countPendingPayments(tenantId: string) {
    const postedIds = await this.getPostedSourceIds(tenantId, 'crm_payment');
    return this.prisma.crmPayment.count({
      where: {
        tenantId,
        status: 'completed',
        id: { notIn: postedIds },
      },
    });
  }

  private async getPostedSourceIds(
    tenantId: string,
    sourceType: PendingPostingSourceType,
  ) {
    const entries = await this.prisma.accountingJournalEntry.findMany({
      where: {
        tenantId,
        sourceType,
        status: 'posted',
        sourceId: { not: null },
      },
      select: { sourceId: true },
    });

    return entries
      .map((entry) => entry.sourceId)
      .filter((id): id is string => Boolean(id));
  }
}
