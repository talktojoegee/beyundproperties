import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@saas/database';
import { PaginatedResult } from '@saas/domain-property';
import { TenantService } from '@saas/tenancy';
import { CreateCrmPaymentInput, UpdateCrmPaymentInput } from '@saas/validation';
import { CrmPaystackService } from './crm-paystack.service';
import { AccountingJournalLookupService } from '@saas/addon-accounting';

@Injectable()
export class CrmPaymentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantService: TenantService,
    private readonly paystack: CrmPaystackService,
    private readonly journalLookup: AccountingJournalLookupService,
  ) {}

  async list(
    tenantId: string,
    query: {
      page: number;
      limit: number;
      search?: string;
      status?: string;
      invoiceId?: string;
      dateFrom?: string;
      dateTo?: string;
    },
  ): Promise<PaginatedResult<ReturnType<typeof this.toDto>>> {
    const paidAt = this.buildPaidAtFilter(query.dateFrom, query.dateTo);
    const where = {
      tenantId,
      ...(query.status ? { status: query.status as never } : {}),
      ...(query.invoiceId ? { invoiceId: query.invoiceId } : {}),
      ...(paidAt ? { paidAt } : {}),
      ...(query.search
        ? {
            OR: [
              {
                reference: {
                  contains: query.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                invoice: {
                  invoiceNumber: {
                    contains: query.search,
                    mode: 'insensitive' as const,
                  },
                },
              },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.crmPayment.count({ where }),
      this.prisma.crmPayment.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ createdAt: 'desc' }],
        include: {
          invoice: true,
          lead: true,
          contact: true,
        },
      }),
    ]);

    const postedMap = await this.journalLookup.getPostedMap(
      tenantId,
      'crm_payment',
      rows.map((row) => row.id),
    );

    return {
      data: this.journalLookup.enrichWithJournal(
        rows.map((row) => this.toDto(row)),
        postedMap,
      ),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async getStats(
    tenantId: string,
    query?: { dateFrom?: string; dateTo?: string },
  ) {
    const paidAt = this.buildPaidAtFilter(query?.dateFrom, query?.dateTo);
    const payments = await this.prisma.crmPayment.findMany({
      where: {
        tenantId,
        ...(paidAt ? { paidAt } : {}),
      },
      select: { status: true, amount: true },
    });

    let completedCount = 0;
    let pendingCount = 0;
    let failedCount = 0;
    let refundedCount = 0;
    let totalCollected = 0;
    let pendingAmount = 0;

    for (const payment of payments) {
      const amount = Number(payment.amount.toString());
      if (payment.status === 'completed') {
        completedCount += 1;
        totalCollected += amount;
      } else if (payment.status === 'pending') {
        pendingCount += 1;
        pendingAmount += amount;
      } else if (payment.status === 'failed') {
        failedCount += 1;
      } else if (payment.status === 'refunded') {
        refundedCount += 1;
      }
    }

    return {
      totalPayments: payments.length,
      completedCount,
      pendingCount,
      failedCount,
      refundedCount,
      totalCollected: totalCollected.toFixed(2),
      pendingAmount: pendingAmount.toFixed(2),
    };
  }

  async create(tenantId: string, input: CreateCrmPaymentInput) {
    await this.validateRelations(
      tenantId,
      input.invoiceId,
      input.leadId,
      input.contactId,
    );

    const status = input.status ?? 'completed';
    const created = await this.prisma.crmPayment.create({
      data: {
        tenantId,
        invoiceId: input.invoiceId ?? null,
        leadId: input.leadId ?? null,
        contactId: input.contactId ?? null,
        amount: input.amount,
        method: input.method ?? 'bank_transfer',
        status,
        reference: input.reference?.trim() || null,
        paidAt: input.paidAt
          ? new Date(input.paidAt)
          : status === 'completed'
            ? new Date()
            : null,
        notes: input.notes?.trim() || null,
      },
      include: {
        invoice: true,
        lead: true,
        contact: true,
      },
    });

    if (created.invoiceId && status === 'completed') {
      await this.syncInvoicePaymentStatus(tenantId, created.invoiceId);
    }

    return this.toDto(created);
  }

  async update(tenantId: string, id: string, input: UpdateCrmPaymentInput) {
    await this.requirePayment(tenantId, id);

    const updated = await this.prisma.crmPayment.update({
      where: { id },
      data: {
        amount: input.amount,
        method: input.method,
        status: input.status,
        reference:
          input.reference === undefined
            ? undefined
            : input.reference?.trim() || null,
        paidAt:
          input.paidAt === undefined
            ? undefined
            : input.paidAt
              ? new Date(input.paidAt)
              : null,
        notes:
          input.notes === undefined ? undefined : input.notes?.trim() || null,
      },
      include: {
        invoice: true,
        lead: true,
        contact: true,
      },
    });

    if (updated.invoiceId && updated.status === 'completed') {
      await this.syncInvoicePaymentStatus(tenantId, updated.invoiceId);
    }

    return this.toDto(updated);
  }

  async remove(tenantId: string, id: string) {
    const payment = await this.requirePayment(tenantId, id);
    await this.prisma.crmPayment.delete({ where: { id } });
    if (payment.invoiceId) {
      await this.syncInvoicePaymentStatus(tenantId, payment.invoiceId);
    }
    return { message: 'Payment deleted' };
  }

  async getReceipt(tenantId: string, id: string) {
    const payment = await this.requirePayment(tenantId, id);
    const tenant = await this.prisma.tenant.findFirst({
      where: { id: tenantId, deletedAt: null },
      select: { name: true },
    });

    const paidAt = payment.paidAt ?? payment.createdAt;
    const dateStr = this.formatReceiptDate(paidAt);
    const amount = Number(payment.amount).toLocaleString('en-NG', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    const invoiceNumber = payment.invoice?.invoiceNumber ?? '—';
    const reference = payment.reference ?? '—';
    const method = payment.method.replace(/_/g, ' ');
    const tenantName = tenant?.name ?? 'Receipt';

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Receipt — ${invoiceNumber}</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 640px; margin: 2rem auto; color: #0f172a; }
    h1 { font-size: 1.5rem; margin-bottom: 0.25rem; }
    .muted { color: #64748b; font-size: 0.875rem; }
    table { width: 100%; border-collapse: collapse; margin-top: 1.5rem; }
    td { padding: 0.5rem 0; border-bottom: 1px solid #e2e8f0; }
    td:first-child { color: #64748b; width: 40%; }
    .amount { font-size: 1.25rem; font-weight: 700; color: #059669; }
  </style>
</head>
<body>
  <h1>Payment receipt</h1>
  <p class="muted">${tenantName}</p>
  <table>
    <tr><td>Invoice</td><td>${invoiceNumber}</td></tr>
    <tr><td>Date</td><td>${dateStr}</td></tr>
    <tr><td>Amount</td><td class="amount">₦${amount}</td></tr>
    <tr><td>Method</td><td>${method}</td></tr>
    <tr><td>Reference</td><td>${reference}</td></tr>
    <tr><td>Status</td><td>${payment.status}</td></tr>
  </table>
  ${payment.notes ? `<p class="muted" style="margin-top:1.5rem">Notes: ${payment.notes}</p>` : ''}
</body>
</html>`;

    return {
      html,
      filename: `receipt-${invoiceNumber}-${payment.id.slice(0, 8)}.html`,
    };
  }

  async initializePublicPayment(
    publicToken: string,
    amount: number,
    email: string,
  ) {
    const invoice = await this.requirePayableInvoice(publicToken);
    this.assertPaymentAmount(invoice, amount);

    const credentials =
      await this.tenantService.resolveTenantPaymentCredentials(
        invoice.tenantId,
      );

    if (
      !credentials.configured ||
      !credentials.publicKey ||
      !credentials.secretKey
    ) {
      throw new BadRequestException(
        'Online payments are not configured for this organization',
      );
    }

    const reference = this.buildPaymentReference(invoice.invoiceNumber);
    const initialized = await this.paystack.initializeTransaction({
      secretKey: credentials.secretKey,
      email,
      amount,
      reference,
      metadata: {
        tenantId: invoice.tenantId,
        invoiceId: invoice.id,
        publicToken,
        invoiceNumber: invoice.invoiceNumber,
      },
    });

    return {
      reference: initialized.reference,
      accessCode: initialized.accessCode,
      publicKey: credentials.publicKey,
      amount,
      email,
    };
  }

  async verifyPublicPayment(publicToken: string, reference: string) {
    const invoice = await this.requirePayableInvoice(publicToken);

    const existing = await this.prisma.crmPayment.findFirst({
      where: {
        tenantId: invoice.tenantId,
        reference,
        status: 'completed',
      },
      include: {
        invoice: true,
        lead: true,
        contact: true,
      },
    });

    if (existing) {
      return this.toDto(existing);
    }

    const credentials =
      await this.tenantService.resolveTenantPaymentCredentials(
        invoice.tenantId,
      );

    if (!credentials.secretKey) {
      throw new BadRequestException(
        'Online payments are not configured for this organization',
      );
    }

    const verification = await this.paystack.verifyTransaction(
      credentials.secretKey,
      reference,
    );

    if (verification.status !== 'success') {
      throw new BadRequestException('Payment was not successful');
    }

    const metadata = verification.metadata ?? {};
    const metadataInvoiceId =
      typeof metadata.invoiceId === 'string' ? metadata.invoiceId : null;
    const metadataPublicToken =
      typeof metadata.publicToken === 'string' ? metadata.publicToken : null;

    if (
      metadataInvoiceId !== invoice.id ||
      metadataPublicToken !== publicToken
    ) {
      throw new BadRequestException('Payment does not match this invoice');
    }

    const paidAmount = verification.amount / 100;
    const balance = this.invoiceBalance(invoice);

    if (paidAmount > balance + 0.01) {
      throw new BadRequestException('Paid amount exceeds invoice balance');
    }

    return this.create(invoice.tenantId, {
      invoiceId: invoice.id,
      leadId: invoice.leadId ?? undefined,
      contactId: invoice.contactId ?? undefined,
      amount: paidAmount,
      method: 'card',
      status: 'completed',
      reference: verification.reference,
      notes: 'Paystack online payment',
    });
  }

  /** @deprecated Use initializePublicPayment + verifyPublicPayment */
  async createPublicPayment(publicToken: string, amount: number) {
    throw new BadRequestException(
      'Direct payment is disabled. Use Paystack checkout.',
    );
  }

  private async requirePayableInvoice(publicToken: string) {
    const invoice = await this.prisma.crmInvoice.findFirst({
      where: {
        publicToken,
        deletedAt: null,
        status: { in: ['sent', 'partly_paid', 'overdue'] },
      },
    });

    if (!invoice) {
      throw new NotFoundException('Invoice not available for payment');
    }

    return invoice;
  }

  private assertPaymentAmount(
    invoice: {
      totalAmount: { toString(): string };
      paidAmount: { toString(): string };
    },
    amount: number,
  ) {
    const balance = this.invoiceBalance(invoice);

    if (amount > balance) {
      throw new BadRequestException(
        `Amount cannot exceed balance of ₦${balance.toFixed(2)}`,
      );
    }
  }

  private invoiceBalance(invoice: {
    totalAmount: { toString(): string };
    paidAmount: { toString(): string };
  }) {
    const total = Number(invoice.totalAmount);
    const paid = Number(invoice.paidAmount);
    return Math.max(total - paid, 0);
  }

  private buildPaymentReference(invoiceNumber: string) {
    const suffix = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
    return `INV-${invoiceNumber}-${suffix}`.replace(/[^a-zA-Z0-9-_]/g, '-');
  }

  private formatReceiptDate(date: Date) {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${day}/${month}/${year}, ${hours}:${minutes}`;
  }

  private async syncInvoicePaymentStatus(tenantId: string, invoiceId: string) {
    const invoice = await this.prisma.crmInvoice.findFirst({
      where: { id: invoiceId, tenantId, deletedAt: null },
    });
    if (
      !invoice ||
      invoice.status === 'cancelled' ||
      invoice.status === 'draft'
    ) {
      return;
    }

    const payments = await this.prisma.crmPayment.findMany({
      where: { tenantId, invoiceId, status: 'completed' },
      select: { amount: true },
    });

    const paidAmount = payments.reduce(
      (sum, payment) => sum + Number(payment.amount),
      0,
    );
    const totalAmount = Number(invoice.totalAmount);

    let status = invoice.status;
    if (paidAmount <= 0) {
      status = invoice.issuedAt ? 'sent' : 'sent';
    } else if (paidAmount >= totalAmount) {
      status = 'paid';
    } else {
      status = 'partly_paid';
    }

    await this.prisma.crmInvoice.updateMany({
      where: { id: invoiceId, tenantId, deletedAt: null },
      data: {
        paidAmount,
        status: status as never,
        paidAt: paidAmount >= totalAmount ? new Date() : null,
      },
    });
  }

  private async validateRelations(
    tenantId: string,
    invoiceId?: string,
    leadId?: string,
    contactId?: string,
  ) {
    if (invoiceId) {
      const invoice = await this.prisma.crmInvoice.findFirst({
        where: { id: invoiceId, tenantId, deletedAt: null },
      });
      if (!invoice) throw new BadRequestException('Invoice not found');
    }
    if (leadId) {
      const lead = await this.prisma.crmLead.findFirst({
        where: { id: leadId, tenantId, deletedAt: null },
      });
      if (!lead) throw new BadRequestException('Lead not found');
    }
    if (contactId) {
      const contact = await this.prisma.crmContact.findFirst({
        where: { id: contactId, tenantId, deletedAt: null },
      });
      if (!contact) throw new BadRequestException('Contact not found');
    }
  }

  private buildPaidAtFilter(dateFrom?: string, dateTo?: string) {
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

  private async requirePayment(tenantId: string, id: string) {
    const payment = await this.prisma.crmPayment.findFirst({
      where: { id, tenantId },
      include: {
        invoice: true,
        lead: true,
        contact: true,
      },
    });
    if (!payment) throw new NotFoundException('Payment not found');
    return payment;
  }

  private toDto(row: {
    id: string;
    invoiceId: string | null;
    leadId: string | null;
    contactId: string | null;
    amount: { toString(): string };
    method: string;
    status: string;
    reference: string | null;
    paidAt: Date | null;
    notes: string | null;
    createdAt: Date;
    updatedAt: Date;
    invoice?: { invoiceNumber: string } | null;
    lead?: { title: string } | null;
    contact?: { firstName: string; lastName: string } | null;
  }) {
    return {
      id: row.id,
      invoiceId: row.invoiceId,
      invoiceNumber: row.invoice?.invoiceNumber ?? null,
      leadId: row.leadId,
      leadTitle: row.lead?.title ?? null,
      contactId: row.contactId,
      contactName: row.contact
        ? `${row.contact.firstName} ${row.contact.lastName}`.trim()
        : null,
      amount: row.amount.toString(),
      method: row.method,
      status: row.status,
      reference: row.reference,
      paidAt: row.paidAt?.toISOString() ?? null,
      notes: row.notes,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }
}
