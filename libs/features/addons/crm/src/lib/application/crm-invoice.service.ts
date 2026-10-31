import { ConfigService } from '@nestjs/config';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EmailService } from '@saas/auth';
import { PrismaService } from '@saas/database';
import { PaginatedResult } from '@saas/domain-property';
import { TenantService } from '@saas/tenancy';
import {
  CreateCrmInvoiceInput,
  CreateCrmInvoiceLineItemInput,
  UpdateCrmInvoiceInput,
} from '@saas/validation';
import { buildInvoicePdf } from './crm-invoice-pdf.builder';
import { AccountingJournalLookupService } from '@saas/addon-accounting';

function lineItemTotal(item: CreateCrmInvoiceLineItemInput) {
  return (
    item.quantity * item.unitPrice -
    (item.discountAmount ?? 0) +
    (item.taxAmount ?? 0)
  );
}

function computeInvoiceTotals(
  lineItems: CreateCrmInvoiceLineItemInput[],
  invoiceDiscount = 0,
  invoiceTax = 0,
) {
  const amount = lineItems.reduce(
    (sum, item) => sum + item.quantity * item.unitPrice,
    0,
  );
  const lineDiscount = lineItems.reduce(
    (sum, item) => sum + (item.discountAmount ?? 0),
    0,
  );
  const lineTax = lineItems.reduce(
    (sum, item) => sum + (item.taxAmount ?? 0),
    0,
  );
  const discountAmount = invoiceDiscount;
  const taxAmount = invoiceTax;
  const totalAmount =
    amount - lineDiscount - discountAmount + lineTax + taxAmount;

  return {
    amount,
    discountAmount,
    taxAmount,
    totalAmount,
  };
}

@Injectable()
export class CrmInvoiceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
    private readonly configService: ConfigService,
    private readonly tenantService: TenantService,
    private readonly journalLookup: AccountingJournalLookupService,
  ) {}

  async list(
    tenantId: string,
    query: {
      page: number;
      limit: number;
      search?: string;
      status?: string;
      leadId?: string;
      dateFrom?: string;
      dateTo?: string;
    },
  ): Promise<PaginatedResult<ReturnType<typeof this.toDto>>> {
    const createdAt = this.buildCreatedAtFilter(query.dateFrom, query.dateTo);
    const where = {
      tenantId,
      deletedAt: null,
      ...(query.status ? { status: query.status as never } : {}),
      ...(query.leadId ? { leadId: query.leadId } : {}),
      ...(createdAt ? { createdAt } : {}),
      ...(query.search
        ? {
            OR: [
              {
                title: { contains: query.search, mode: 'insensitive' as const },
              },
              {
                invoiceNumber: {
                  contains: query.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                contact: {
                  OR: [
                    {
                      firstName: {
                        contains: query.search,
                        mode: 'insensitive' as const,
                      },
                    },
                    {
                      lastName: {
                        contains: query.search,
                        mode: 'insensitive' as const,
                      },
                    },
                  ],
                },
              },
              {
                lead: {
                  title: {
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
      this.prisma.crmInvoice.count({ where }),
      this.prisma.crmInvoice.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ createdAt: 'desc' }],
        include: { lead: true, contact: true },
      }),
    ]);

    const postedMap = await this.journalLookup.getPostedMap(
      tenantId,
      'crm_invoice',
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

  async getById(tenantId: string, id: string) {
    const invoice = await this.requireInvoice(tenantId, id);
    return this.toDto(invoice);
  }

  async getNextNumber(tenantId: string) {
    const count = await this.prisma.crmInvoice.count({ where: { tenantId } });
    const next = count + 1;
    return { invoiceNumber: `INV-${String(next).padStart(5, '0')}` };
  }

  async getStats(
    tenantId: string,
    query?: { dateFrom?: string; dateTo?: string },
  ) {
    const createdAt = this.buildCreatedAtFilter(query?.dateFrom, query?.dateTo);
    return this.computeStats(
      await this.prisma.crmInvoice.findMany({
        where: {
          tenantId,
          deletedAt: null,
          ...(createdAt ? { createdAt } : {}),
        },
        select: { status: true, totalAmount: true },
      }),
    );
  }

  async getOverview(
    tenantId: string,
    query: { dateFrom?: string; dateTo?: string; status?: string },
  ) {
    const createdAt = this.buildCreatedAtFilter(query.dateFrom, query.dateTo);
    const invoiceWhere = {
      tenantId,
      deletedAt: null,
      ...(createdAt ? { createdAt } : {}),
      ...(query.status ? { status: query.status as never } : {}),
    };

    const [invoices, payments] = await Promise.all([
      this.prisma.crmInvoice.findMany({
        where: invoiceWhere,
        select: {
          id: true,
          invoiceNumber: true,
          title: true,
          totalAmount: true,
          paidAmount: true,
          status: true,
          leadId: true,
          contactId: true,
          createdAt: true,
          paidAt: true,
          lead: { select: { title: true } },
          contact: { select: { firstName: true, lastName: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.crmPayment.findMany({
        where: {
          tenantId,
          ...(createdAt ? { createdAt } : {}),
        },
        select: {
          id: true,
          amount: true,
          status: true,
          reference: true,
          paidAt: true,
          createdAt: true,
          invoice: { select: { invoiceNumber: true } },
          lead: { select: { title: true } },
          contact: { select: { firstName: true, lastName: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
    ]);

    const stats = this.computeStats(invoices);
    const invoicesByStatus = this.buildStatusBreakdown(invoices);
    const revenueTrend = this.buildRevenueTrend(invoices, payments);
    const recentTransactions = this.buildRecentTransactions(invoices, payments);
    const topCustomers = this.buildTopCustomers(invoices);

    return {
      stats,
      invoicesByStatus,
      revenueTrend,
      recentTransactions,
      topCustomers,
    };
  }

  private buildCreatedAtFilter(dateFrom?: string, dateTo?: string) {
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

  private computeStats(
    invoices: Array<{ status: string; totalAmount: { toString(): string } }>,
  ) {
    let draftCount = 0;
    let sentCount = 0;
    let paidCount = 0;
    let partlyPaidCount = 0;
    let overdueCount = 0;
    let outstandingAmount = 0;
    let paidAmount = 0;

    for (const invoice of invoices) {
      const amount = Number(invoice.totalAmount);
      const collected = Number(
        'paidAmount' in invoice && invoice.paidAmount != null
          ? invoice.paidAmount
          : invoice.status === 'paid'
            ? invoice.totalAmount
            : 0,
      );
      if (invoice.status === 'draft') draftCount += 1;
      if (invoice.status === 'sent') {
        sentCount += 1;
        outstandingAmount += amount - collected;
      }
      if (invoice.status === 'partly_paid') {
        partlyPaidCount += 1;
        outstandingAmount += amount - collected;
        paidAmount += collected;
      }
      if (invoice.status === 'paid') {
        paidCount += 1;
        paidAmount += amount;
      }
      if (invoice.status === 'overdue') {
        overdueCount += 1;
        outstandingAmount += amount - collected;
      }
    }

    return {
      totalInvoices: invoices.length,
      draftCount,
      sentCount,
      partlyPaidCount,
      paidCount,
      overdueCount,
      outstandingAmount: outstandingAmount.toFixed(2),
      paidAmount: paidAmount.toFixed(2),
    };
  }

  private buildStatusBreakdown(
    invoices: Array<{ status: string; totalAmount: { toString(): string } }>,
  ) {
    const map = new Map<string, { count: number; amount: number }>();

    for (const invoice of invoices) {
      const current = map.get(invoice.status) ?? { count: 0, amount: 0 };
      current.count += 1;
      current.amount += Number(invoice.totalAmount);
      map.set(invoice.status, current);
    }

    return [...map.entries()].map(([status, value]) => ({
      status,
      count: value.count,
      amount: value.amount.toFixed(2),
    }));
  }

  private buildRevenueTrend(
    invoices: Array<{
      totalAmount: { toString(): string };
      createdAt: Date;
      paidAt: Date | null;
      status: string;
    }>,
    payments: Array<{
      amount: { toString(): string };
      status: string;
      paidAt: Date | null;
      createdAt: Date;
    }>,
  ) {
    const buckets = this.buildMonthBuckets(6);

    return buckets.map((bucket) => {
      let invoiced = 0;
      let collected = 0;

      for (const invoice of invoices) {
        if (
          invoice.createdAt >= bucket.start &&
          invoice.createdAt <= bucket.end &&
          invoice.status !== 'cancelled'
        ) {
          invoiced += Number(invoice.totalAmount);
        }
      }

      for (const payment of payments) {
        const occurredAt = payment.paidAt ?? payment.createdAt;
        if (
          payment.status === 'completed' &&
          occurredAt >= bucket.start &&
          occurredAt <= bucket.end
        ) {
          collected += Number(payment.amount);
        }
      }

      return {
        month: bucket.key,
        label: bucket.label,
        invoiced: invoiced.toFixed(2),
        collected: collected.toFixed(2),
      };
    });
  }

  private buildMonthBuckets(months: number) {
    const buckets: Array<{
      key: string;
      label: string;
      start: Date;
      end: Date;
    }> = [];
    const now = new Date();

    for (let index = months - 1; index >= 0; index -= 1) {
      const start = new Date(now.getFullYear(), now.getMonth() - index, 1);
      const end = new Date(
        start.getFullYear(),
        start.getMonth() + 1,
        0,
        23,
        59,
        59,
        999,
      );
      buckets.push({
        key: `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}`,
        label: start.toLocaleString('en', { month: 'short', year: '2-digit' }),
        start,
        end,
      });
    }

    return buckets;
  }

  private buildRecentTransactions(
    invoices: Array<{
      id: string;
      invoiceNumber: string;
      title: string;
      totalAmount: { toString(): string };
      status: string;
      createdAt: Date;
      lead?: { title: string } | null;
      contact?: { firstName: string; lastName: string } | null;
    }>,
    payments: Array<{
      id: string;
      amount: { toString(): string };
      status: string;
      reference: string | null;
      paidAt: Date | null;
      createdAt: Date;
      invoice?: { invoiceNumber: string } | null;
      lead?: { title: string } | null;
      contact?: { firstName: string; lastName: string } | null;
    }>,
  ) {
    const invoiceRows = invoices.slice(0, 10).map((invoice) => ({
      id: invoice.id,
      type: 'invoice' as const,
      reference: invoice.invoiceNumber,
      customerName: invoice.contact
        ? `${invoice.contact.firstName} ${invoice.contact.lastName}`.trim()
        : (invoice.lead?.title ?? null),
      amount: invoice.totalAmount.toString(),
      status: invoice.status,
      occurredAt: invoice.createdAt.toISOString(),
    }));

    const paymentRows = payments.slice(0, 10).map((payment) => ({
      id: payment.id,
      type: 'payment' as const,
      reference:
        payment.reference ?? payment.invoice?.invoiceNumber ?? 'Payment',
      customerName: payment.contact
        ? `${payment.contact.firstName} ${payment.contact.lastName}`.trim()
        : (payment.lead?.title ?? null),
      amount: payment.amount.toString(),
      status: payment.status,
      occurredAt: (payment.paidAt ?? payment.createdAt).toISOString(),
    }));

    return [...invoiceRows, ...paymentRows]
      .sort(
        (left, right) =>
          new Date(right.occurredAt).getTime() -
          new Date(left.occurredAt).getTime(),
      )
      .slice(0, 10);
  }

  private buildTopCustomers(
    invoices: Array<{
      totalAmount: { toString(): string };
      status: string;
      leadId: string | null;
      contactId: string | null;
      lead?: { title: string } | null;
      contact?: { firstName: string; lastName: string } | null;
    }>,
  ) {
    const map = new Map<
      string,
      {
        id: string;
        name: string;
        kind: 'lead' | 'contact';
        invoiceCount: number;
        totalAmount: number;
      }
    >();

    for (const invoice of invoices) {
      if (invoice.status === 'cancelled' || invoice.status === 'draft') {
        continue;
      }

      if (invoice.contactId && invoice.contact) {
        const key = `contact:${invoice.contactId}`;
        const current = map.get(key) ?? {
          id: invoice.contactId,
          name: `${invoice.contact.firstName} ${invoice.contact.lastName}`.trim(),
          kind: 'contact' as const,
          invoiceCount: 0,
          totalAmount: 0,
        };
        current.invoiceCount += 1;
        current.totalAmount += Number(invoice.totalAmount);
        map.set(key, current);
        continue;
      }

      if (invoice.leadId && invoice.lead) {
        const key = `lead:${invoice.leadId}`;
        const current = map.get(key) ?? {
          id: invoice.leadId,
          name: invoice.lead.title,
          kind: 'lead' as const,
          invoiceCount: 0,
          totalAmount: 0,
        };
        current.invoiceCount += 1;
        current.totalAmount += Number(invoice.totalAmount);
        map.set(key, current);
      }
    }

    return [...map.values()]
      .sort((left, right) => right.totalAmount - left.totalAmount)
      .slice(0, 5)
      .map((item) => ({
        id: item.id,
        name: item.name,
        kind: item.kind,
        invoiceCount: item.invoiceCount,
        totalAmount: item.totalAmount.toFixed(2),
      }));
  }

  async create(
    tenantId: string,
    input: CreateCrmInvoiceInput,
    createdByMembershipId?: string,
  ) {
    await this.validateRelations(tenantId, input.leadId, input.contactId);

    const { invoiceNumber } = await this.getNextNumber(tenantId);
    const lineItems = input.lineItems ?? [];
    const totals =
      lineItems.length > 0
        ? computeInvoiceTotals(
            lineItems,
            input.discountAmount ?? 0,
            input.taxAmount ?? 0,
          )
        : {
            amount: input.amount ?? 0,
            discountAmount: input.discountAmount ?? 0,
            taxAmount: input.taxAmount ?? 0,
            totalAmount:
              (input.amount ?? 0) -
              (input.discountAmount ?? 0) +
              (input.taxAmount ?? 0),
          };

    const { amount, discountAmount, taxAmount, totalAmount } = totals;
    const status = input.status ?? 'draft';

    const created = await this.prisma.crmInvoice.create({
      data: {
        tenantId,
        invoiceNumber,
        title: input.title.trim(),
        leadId: input.leadId ?? null,
        contactId: input.contactId ?? null,
        createdByMembershipId: createdByMembershipId ?? null,
        amount,
        discountAmount,
        taxAmount,
        totalAmount,
        status,
        invoiceDate: input.invoiceDate
          ? new Date(input.invoiceDate)
          : new Date(),
        dueDate: input.dueDate ? new Date(input.dueDate) : null,
        issuedAt: status === 'sent' ? new Date() : null,
        notes: input.notes?.trim() || null,
        lineItems:
          lineItems.length > 0
            ? {
                create: lineItems.map((item, index) => ({
                  description: item.description.trim(),
                  quantity: item.quantity,
                  unitPrice: item.unitPrice,
                  discountAmount: item.discountAmount ?? 0,
                  taxAmount: item.taxAmount ?? 0,
                  lineTotal: lineItemTotal(item),
                  sortOrder: index,
                })),
              }
            : undefined,
      },
      include: this.invoiceInclude(),
    });

    return this.toDto(created);
  }

  async update(tenantId: string, id: string, input: UpdateCrmInvoiceInput) {
    const existing = await this.requireInvoice(tenantId, id);

    if (input.leadId || input.contactId) {
      await this.validateRelations(
        tenantId,
        input.leadId ?? existing.leadId ?? undefined,
        input.contactId ?? existing.contactId ?? undefined,
      );
    }

    const amount =
      input.amount !== undefined
        ? input.amount
        : Number(existing.amount.toString());
    const discountAmount =
      input.discountAmount !== undefined
        ? input.discountAmount
        : Number(existing.discountAmount.toString());
    const taxAmount =
      input.taxAmount !== undefined
        ? input.taxAmount
        : Number(existing.taxAmount.toString());
    const totalAmount = amount - discountAmount + taxAmount;

    const updated = await this.prisma.crmInvoice.update({
      where: { id },
      data: {
        title: input.title?.trim(),
        leadId: input.leadId,
        contactId: input.contactId,
        amount: input.amount,
        discountAmount: input.discountAmount,
        taxAmount: input.taxAmount,
        totalAmount,
        status: input.status,
        invoiceDate:
          input.invoiceDate === undefined
            ? undefined
            : input.invoiceDate
              ? new Date(input.invoiceDate)
              : null,
        dueDate:
          input.dueDate === undefined
            ? undefined
            : input.dueDate
              ? new Date(input.dueDate)
              : null,
        issuedAt:
          input.status === 'sent' && !existing.issuedAt
            ? new Date()
            : undefined,
        paidAt:
          input.status === 'paid' && !existing.paidAt ? new Date() : undefined,
        notes:
          input.notes === undefined ? undefined : input.notes?.trim() || null,
      },
      include: this.invoiceInclude(),
    });

    return this.toDto(updated);
  }

  private invoiceInclude() {
    return {
      lead: true,
      contact: true,
      createdBy: {
        include: {
          user: {
            select: { firstName: true, lastName: true, email: true },
          },
        },
      },
      lineItems: {
        orderBy: { sortOrder: 'asc' as const },
      },
    };
  }

  async sendByEmail(tenantId: string, id: string, input: { email?: string }) {
    const invoice = await this.requireInvoice(tenantId, id);

    if (invoice.status === 'cancelled') {
      throw new BadRequestException('Cancelled invoices cannot be sent');
    }

    const recipientEmail =
      input.email?.trim() || invoice.contact?.email || invoice.lead?.email;

    if (!recipientEmail) {
      throw new BadRequestException(
        'No recipient email. Link a contact or lead with an email, or provide one.',
      );
    }

    const tenant = await this.prisma.tenant.findFirst({
      where: { id: tenantId, deletedAt: null },
      select: { name: true },
    });

    const appUrl = this.configService.get<string>(
      'APP_URL',
      'http://localhost:4200',
    );
    const payUrl = `${appUrl}/pay/invoice/${invoice.publicToken}`;
    const total = Number(invoice.totalAmount);
    const paid = Number(invoice.paidAmount);
    const balanceDue = Math.max(total - paid, 0).toFixed(2);

    await this.emailService.sendInvoiceEmail({
      to: recipientEmail,
      tenantName: tenant?.name ?? 'Your provider',
      invoiceNumber: invoice.invoiceNumber,
      title: invoice.title,
      totalAmount: total.toFixed(2),
      balanceDue,
      dueDate: invoice.dueDate ? this.formatEmailDate(invoice.dueDate) : null,
      payUrl,
    });

    if (invoice.status === 'draft') {
      await this.prisma.crmInvoice.update({
        where: { id },
        data: { status: 'sent', issuedAt: new Date() },
      });
    }

    return { message: 'Invoice sent', email: recipientEmail };
  }

  async getPdf(tenantId: string, id: string) {
    const invoice = await this.requireInvoice(tenantId, id);
    const tenant = await this.prisma.tenant.findFirst({
      where: { id: tenantId, deletedAt: null },
      select: { name: true },
    });

    const createdByUser = invoice.createdBy?.user;
    const createdByName = createdByUser
      ? `${createdByUser.firstName ?? ''} ${createdByUser.lastName ?? ''}`.trim() ||
        createdByUser.email
      : null;

    const contactName = invoice.contact
      ? `${invoice.contact.firstName} ${invoice.contact.lastName}`.trim()
      : null;

    const buffer = await buildInvoicePdf({
      tenantName: tenant?.name ?? 'Invoice',
      invoiceNumber: invoice.invoiceNumber,
      title: invoice.title,
      status: invoice.status,
      invoiceDate: invoice.invoiceDate,
      dueDate: invoice.dueDate,
      contactName,
      contactEmail: invoice.contact?.email ?? null,
      contactPhone: invoice.contact?.phone ?? null,
      contactCompany: invoice.contact?.company ?? null,
      leadTitle: invoice.lead?.title ?? null,
      createdByName,
      amount: invoice.amount.toString(),
      discountAmount: invoice.discountAmount.toString(),
      taxAmount: invoice.taxAmount.toString(),
      totalAmount: invoice.totalAmount.toString(),
      paidAmount: invoice.paidAmount.toString(),
      notes: invoice.notes,
      lineItems: (invoice.lineItems ?? []).map((item) => ({
        description: item.description,
        quantity: item.quantity.toString(),
        unitPrice: item.unitPrice.toString(),
        discountAmount: item.discountAmount.toString(),
        taxAmount: item.taxAmount.toString(),
        lineTotal: item.lineTotal.toString(),
      })),
    });

    return {
      pdf: buffer.toString('base64'),
      filename: `${invoice.invoiceNumber}.pdf`,
      contentType: 'application/pdf',
    };
  }

  async getPublicByToken(token: string) {
    const invoice = await this.prisma.crmInvoice.findFirst({
      where: {
        publicToken: token,
        deletedAt: null,
        status: { not: 'cancelled' },
      },
      include: {
        tenant: { select: { name: true, config: true } },
        contact: { select: { email: true } },
        lead: { select: { email: true } },
        lineItems: {
          orderBy: { sortOrder: 'asc' },
        },
      },
    });

    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }

    const total = Number(invoice.totalAmount);
    const paid = Number(invoice.paidAmount);
    const balanceDue = Math.max(total - paid, 0).toFixed(2);
    const paymentCredentials = this.tenantService.readPaymentCredentials(
      (invoice.tenant.config as Record<string, unknown>) ?? {},
    );
    const payerEmail =
      invoice.contact?.email?.trim() || invoice.lead?.email?.trim() || null;

    return {
      invoiceNumber: invoice.invoiceNumber,
      title: invoice.title,
      status: invoice.status,
      tenantName: invoice.tenant.name,
      invoiceDate: invoice.invoiceDate?.toISOString().slice(0, 10) ?? null,
      dueDate: invoice.dueDate?.toISOString().slice(0, 10) ?? null,
      totalAmount: total.toFixed(2),
      paidAmount: paid.toFixed(2),
      balanceDue,
      lineItems: invoice.lineItems.map((item) => ({
        description: item.description,
        quantity: item.quantity.toString(),
        unitPrice: item.unitPrice.toString(),
        lineTotal: item.lineTotal.toString(),
      })),
      payment: {
        enabled: paymentCredentials.enabled,
        ready: paymentCredentials.configured,
        paystackPublicKey: paymentCredentials.publicKey ?? null,
        payerEmail,
      },
    };
  }

  async archive(tenantId: string, id: string) {
    const invoice = await this.requireInvoice(tenantId, id);
    if (invoice.status === 'paid') {
      throw new BadRequestException('Paid invoices cannot be archived');
    }
    if (invoice.deletedAt) {
      throw new BadRequestException('Invoice is already archived');
    }
    await this.prisma.crmInvoice.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        status: invoice.status === 'draft' ? 'cancelled' : invoice.status,
      },
    });
    return { message: 'Invoice archived' };
  }

  private async validateRelations(
    tenantId: string,
    leadId?: string,
    contactId?: string,
  ) {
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

  private async requireInvoice(tenantId: string, id: string) {
    const invoice = await this.prisma.crmInvoice.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: this.invoiceInclude(),
    });
    if (!invoice) throw new NotFoundException('Invoice not found');
    return invoice;
  }

  private toDto(row: {
    id: string;
    publicToken: string;
    invoiceNumber: string;
    title: string;
    leadId: string | null;
    contactId: string | null;
    amount: { toString(): string };
    discountAmount: { toString(): string };
    taxAmount: { toString(): string };
    totalAmount: { toString(): string };
    paidAmount: { toString(): string };
    status: string;
    invoiceDate: Date | null;
    dueDate: Date | null;
    issuedAt: Date | null;
    paidAt: Date | null;
    notes: string | null;
    createdAt: Date;
    updatedAt: Date;
    lead?: {
      title: string;
      email: string | null;
      phone: string | null;
    } | null;
    contact?: {
      firstName: string;
      lastName: string;
      email: string | null;
      phone: string | null;
      company: string | null;
    } | null;
    createdBy?: {
      user?: {
        firstName: string | null;
        lastName: string | null;
        email: string;
      } | null;
    } | null;
    lineItems?: Array<{
      id: string;
      description: string;
      quantity: { toString(): string };
      unitPrice: { toString(): string };
      discountAmount: { toString(): string };
      taxAmount: { toString(): string };
      lineTotal: { toString(): string };
      sortOrder: number;
    }>;
  }) {
    const createdByUser = row.createdBy?.user;
    const createdByName = createdByUser
      ? `${createdByUser.firstName ?? ''} ${createdByUser.lastName ?? ''}`.trim() ||
        createdByUser.email
      : null;

    return {
      id: row.id,
      publicToken: row.publicToken,
      invoiceNumber: row.invoiceNumber,
      title: row.title,
      leadId: row.leadId,
      leadTitle: row.lead?.title ?? null,
      leadEmail: row.lead?.email ?? null,
      leadPhone: row.lead?.phone ?? null,
      contactId: row.contactId,
      contactName: row.contact
        ? `${row.contact.firstName} ${row.contact.lastName}`.trim()
        : null,
      contactEmail: row.contact?.email ?? null,
      contactPhone: row.contact?.phone ?? null,
      contactCompany: row.contact?.company ?? null,
      createdByName,
      amount: row.amount.toString(),
      discountAmount: row.discountAmount.toString(),
      taxAmount: row.taxAmount.toString(),
      totalAmount: row.totalAmount.toString(),
      paidAmount: row.paidAmount.toString(),
      status: row.status,
      invoiceDate: row.invoiceDate?.toISOString().slice(0, 10) ?? null,
      dueDate: row.dueDate?.toISOString().slice(0, 10) ?? null,
      issuedAt: row.issuedAt?.toISOString() ?? null,
      paidAt: row.paidAt?.toISOString() ?? null,
      notes: row.notes,
      lineItems: row.lineItems?.map((item) => ({
        id: item.id,
        description: item.description,
        quantity: item.quantity.toString(),
        unitPrice: item.unitPrice.toString(),
        discountAmount: item.discountAmount.toString(),
        taxAmount: item.taxAmount.toString(),
        lineTotal: item.lineTotal.toString(),
        sortOrder: item.sortOrder,
      })),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private formatEmailDate(date: Date) {
    const day = String(date.getUTCDate()).padStart(2, '0');
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const year = date.getUTCFullYear();
    return `${day}/${month}/${year}`;
  }
}
