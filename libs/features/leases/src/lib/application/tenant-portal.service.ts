import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import { readFile } from 'fs/promises';
import * as path from 'path';
import { PasswordService, TokenService } from '@saas/auth';
import { ObjectStorageService, Prisma, PrismaService } from '@saas/database';
import {
  LeasePaymentDto,
  LeaseRenewalRequestDto,
  ResidentPortalInviteDto,
  TenantPortalAuthDto,
  TenantPortalCalendarEventDto,
  TenantPortalDocumentDto,
  TenantPortalDocumentFileDto,
  TenantPortalDocumentPageDto,
  TenantPortalHomeDto,
  TenantPortalInvoiceDetailDto,
  TenantPortalInvoiceDto,
  TenantPortalInvoicePageDto,
  TenantPortalInvoicePayDto,
  TenantPortalLeaseDto,
  MaintenanceScheduleDto,
  TenantPortalMaintenanceDetailDto,
  TenantPortalMaintenanceDto,
  TenantPortalMaintenancePageDto,
  TenantPortalPaymentPageDto,
  TenantPortalRenewalPageDto,
  TenantPortalResidentDto,
  TenantPortalWorkspaceDto,
} from '@saas/types';
import {
  EnableResidentPortalInput,
  MaintenanceMessageInput,
  TenantPortalInvoicePayConfirmInput,
  TenantPortalInvoicePayInput,
  MaintenanceScheduleInput,
  UpdateMaintenanceScheduleInput,
  TenantPortalChangePasswordInput,
  TenantPortalListQuery,
  TenantPortalLoginInput,
  TenantPortalMaintenanceRequestInput,
  TenantPortalRenewalRequestInput,
  UpdateMaintenanceRequestInput,
} from '@saas/validation';
import { buildLeaseReceiptPdf } from './lease-payment-receipt-pdf.builder';

const GENERIC_LOGIN_ERROR = 'Invalid tenant ID or password';

type PortalLeaseRow = {
  id: string;
  startDate: Date;
  endDate: Date | null;
  rentAmount: Prisma.Decimal;
  depositAmount: Prisma.Decimal | null;
  status: string;
  unit: {
    unitNumber: string;
    floor: number | null;
    bedrooms: number | null;
    bathrooms: Prisma.Decimal | null;
    sqft: number | null;
    building: {
      name: string;
      property: {
        id: string;
        name: string;
        description: string | null;
        kind: string | null;
        category: string | null;
        bedrooms: number | null;
        bathrooms: Prisma.Decimal | null;
        areaSqft: Prisma.Decimal | null;
        yearBuilt: number | null;
        amenities: Prisma.JsonValue;
        addressLine1: string | null;
        city: string | null;
        state: string | null;
        images?: Array<{ id: string; filePath: string; fileName: string }>;
      };
    };
  };
  payments?: Array<{
    type: string;
    amount: Prisma.Decimal;
    deletedAt: Date | null;
  }>;
  feeLineItems?: Array<{ amount: Prisma.Decimal }>;
};

type RenewalRow = {
  id: string;
  leaseId: string;
  residentId: string;
  requestedTermMonths: number;
  message: string | null;
  status: string;
  reviewNote: string | null;
  reviewedAt: Date | null;
  createdAt: Date;
  resident: { firstName: string; lastName: string };
  lease: {
    endDate: Date | null;
    unit: {
      unitNumber: string;
      building: { property: { name: string } };
    };
  };
};

@Injectable()
export class TenantPortalService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwords: PasswordService,
    private readonly tokens: TokenService,
    private readonly objectStorage: ObjectStorageService,
  ) {}

  async login(input: TenantPortalLoginInput): Promise<TenantPortalAuthDto> {
    const resident = await this.prisma.resident.findFirst({
      where: {
        portalCode: input.tenantId,
        deletedAt: null,
        tenant: {
          deletedAt: null,
          status: { in: ['active', 'trial'] },
        },
      },
      include: { portalAccess: true, tenant: true },
    });
    const workspace = resident?.tenant;
    if (
      !resident?.portalAccess?.enabled ||
      !resident.portalAccess.passwordHash
    ) {
      throw new UnauthorizedException(GENERIC_LOGIN_ERROR);
    }

    const valid = await this.passwords.compare(
      input.password,
      resident.portalAccess.passwordHash,
    );
    if (!valid || !workspace) {
      throw new UnauthorizedException(GENERIC_LOGIN_ERROR);
    }

    await this.prisma.residentPortalAccess.update({
      where: { id: resident.portalAccess.id },
      data: { lastLoginAt: new Date() },
    });
    await this.recordActivity(workspace.id, resident.id, 'login');

    const expiresIn = this.tokens.getPortalExpiresInSeconds();
    const accessToken = this.tokens.createPortalAccessToken({
      sub: resident.id,
      email: resident.email ?? resident.portalCode,
      sessionId: `resident-portal:${resident.id}`,
      tenantId: workspace.id,
      tenantSlug: workspace.slug,
      typ: 'resident_portal',
    });

    return {
      accessToken,
      expiresIn,
      workspace: this.toWorkspace(workspace),
      resident: this.toResidentDto(resident),
    };
  }

  async logout(tenantId: string, residentId: string) {
    await this.requireResident(tenantId, residentId);
    await this.recordActivity(tenantId, residentId, 'logout');
    return { success: true };
  }

  async getHome(
    tenantId: string,
    residentId: string,
  ): Promise<TenantPortalHomeDto> {
    const [workspace, resident, settings] = await Promise.all([
      this.requireWorkspace(tenantId),
      this.requireResident(tenantId, residentId),
      this.prisma.tenancySettings.findUnique({ where: { tenantId } }),
    ]);

    const lease = await this.findCurrentLease(tenantId, residentId);
    const pendingRenewal = lease
      ? await this.prisma.leaseRenewalRequest.findFirst({
          where: {
            tenantId,
            leaseId: lease.id,
            residentId,
            status: 'pending',
          },
          include: this.renewalInclude(),
          orderBy: { createdAt: 'desc' },
        })
      : null;

    return {
      workspace: this.toWorkspace(workspace),
      resident: this.toResidentDto(resident),
      lease: lease ? this.toLeaseDto(lease) : null,
      pendingRenewal: pendingRenewal ? this.toRenewalDto(pendingRenewal) : null,
      noticePeriodDays: settings?.noticePeriodDays ?? 30,
      renewalReminderDays: settings?.renewalReminderDays ?? 90,
    };
  }

  async listLeases(tenantId: string, residentId: string) {
    const rows = await this.prisma.lease.findMany({
      where: { tenantId, residentId, deletedAt: null },
      include: this.leaseInclude(),
      orderBy: { startDate: 'desc' },
    });
    return rows.map((row) => this.toLeaseDto(row));
  }

  async listPayments(
    tenantId: string,
    residentId: string,
    leaseId: string,
  ): Promise<LeasePaymentDto[]> {
    await this.requireOwnedLease(tenantId, residentId, leaseId);
    const rows = await this.prisma.leasePayment.findMany({
      where: { tenantId, leaseId, deletedAt: null },
      orderBy: { paidAt: 'desc' },
    });
    return rows.map((row) => this.toPaymentDto(row));
  }

  async pagePayments(
    tenantId: string,
    residentId: string,
    query: TenantPortalListQuery,
  ): Promise<TenantPortalPaymentPageDto> {
    const lease = await this.findCurrentLease(tenantId, residentId);
    const empty = {
      items: [],
      page: 1,
      pageSize: query.pageSize,
      total: 0,
      summary: {
        count: 0,
        totalAmount: '0.00',
        balanceDue: '0.00',
        latestPaidAt: null,
        rentCount: 0,
        depositCount: 0,
      },
    };
    if (!lease) return empty;

    const base = {
      tenantId,
      leaseId: lease.id,
      deletedAt: null,
    };
    const paymentType = ['rent', 'deposit', 'balance', 'fee'].includes(
      query.status ?? '',
    )
      ? (query.status as 'rent' | 'deposit' | 'balance' | 'fee')
      : undefined;
    const paidAt = this.dateRange(query.from, query.to);
    const where: Prisma.LeasePaymentWhereInput = {
      ...base,
      ...(paymentType ? { type: paymentType } : {}),
      ...(paidAt ? { paidAt } : {}),
      ...this.paymentSearch(query.search),
    };
    const [total, summaryCount, summarySum, latest, grouped] =
      await Promise.all([
        this.prisma.leasePayment.count({ where }),
        this.prisma.leasePayment.count({ where: base }),
        this.prisma.leasePayment.aggregate({
          where: base,
          _sum: { amount: true },
        }),
        this.prisma.leasePayment.findFirst({
          where: base,
          orderBy: { paidAt: 'desc' },
          select: { paidAt: true },
        }),
        this.prisma.leasePayment.groupBy({
          by: ['type'],
          where: base,
          _count: { _all: true },
        }),
      ]);
    const window = this.pageWindow(query.page, query.pageSize, total);
    const rows = await this.prisma.leasePayment.findMany({
      where,
      orderBy: { paidAt: 'desc' },
      skip: window.skip,
      take: window.take,
    });
    const countFor = (type: string) =>
      grouped.find((row) => row.type === type)?._count._all ?? 0;
    return {
      items: rows.map((row) => this.toPaymentDto(row)),
      page: window.page,
      pageSize: query.pageSize,
      total,
      summary: {
        count: summaryCount,
        totalAmount: (summarySum._sum.amount ?? 0).toString(),
        balanceDue: this.paymentTotals(lease).balanceDue,
        latestPaidAt: latest?.paidAt.toISOString() ?? null,
        rentCount: countFor('rent'),
        depositCount: countFor('deposit'),
      },
    };
  }

  async readPaymentReceipt(
    tenantId: string,
    residentId: string,
    paymentId: string,
  ): Promise<TenantPortalDocumentFileDto> {
    const context = await this.statementContext(tenantId, residentId);
    const payment = context.payments.find((row) => row.id === paymentId);
    if (!payment) {
      throw new NotFoundException('Receipt not found');
    }
    const label = this.paymentLabel(payment.type);
    const pdf = await buildLeaseReceiptPdf({
      tenantName: context.workspace.name,
      receiptNumber: this.receiptNumber(payment.id),
      watermarkName: context.workspace.name,
      watermarkLogo: await this.readBrandLogo(context.workspace.branding),
      issuedAt: payment.paidAt,
      unitNumber: context.lease.unit.unitNumber,
      residentName:
        `${context.resident.firstName} ${context.resident.lastName}`.trim(),
      residentEmail: context.resident.email,
      residentPhone: context.resident.phone,
      leaseStart: context.lease.startDate,
      leaseEnd: context.lease.endDate,
      leaseStatus: context.lease.status,
      invoiceLines: [
        {
          description: label,
          amount: payment.amount.toString(),
        },
      ],
      paymentLines: [
        {
          description: label,
          amount: payment.amount.toString(),
          method: payment.method,
          paidAt: payment.paidAt,
          reference: payment.reference,
        },
      ],
      invoiceTotal: payment.amount.toString(),
      amountPaid: payment.amount.toString(),
      balanceDue: '0.00',
    });
    return {
      fileName: `receipt-${this.receiptNumber(payment.id)}.pdf`,
      mimeType: 'application/pdf',
      file: pdf.toString('base64'),
    };
  }

  async listInvoices(
    tenantId: string,
    residentId: string,
  ): Promise<TenantPortalInvoiceDto[]> {
    const lease = await this.findCurrentLease(tenantId, residentId);
    if (!lease) return [];
    const context = await this.statementContext(tenantId, residentId);
    const rentPaid = context.payments
      .filter((payment) => payment.type !== 'fee')
      .reduce((sum, payment) => sum + Number(payment.amount.toString()), 0);
    const rentAmount = Number(context.lease.rentAmount.toString());
    const invoices: TenantPortalInvoiceDto[] = [
      this.toInvoice(
        'rent',
        `INV-${context.lease.startDate.getUTCFullYear()}-RENT`,
        'Annual rent',
        `Unit ${context.lease.unit.unitNumber}`,
        rentAmount,
        rentPaid,
        context.lease.startDate,
      ),
    ];
    for (const fee of context.fees) {
      const paid = context.payments
        .filter(
          (payment) =>
            payment.type === 'fee' && payment.feeLineItemId === fee.id,
        )
        .reduce((sum, payment) => sum + Number(payment.amount.toString()), 0);
      invoices.push(
        this.toInvoice(
          fee.id,
          `INV-${fee.id.slice(0, 6).toUpperCase()}`,
          fee.label,
          fee.feeTypeSlug.replace(/_/g, ' '),
          Number(fee.amount.toString()),
          paid,
          fee.createdAt,
        ),
      );
    }
    return invoices;
  }

  async pageInvoices(
    tenantId: string,
    residentId: string,
    query: TenantPortalListQuery,
  ): Promise<TenantPortalInvoicePageDto> {
    const invoices = await this.listInvoices(tenantId, residentId);
    const needle = query.search?.toLowerCase();
    const filtered = invoices.filter((invoice) => {
      const day = invoice.issuedAt.slice(0, 10);
      if (query.from && day < query.from) return false;
      if (query.to && day > query.to) return false;
      if (query.status && invoice.status !== query.status) return false;
      if (!needle) return true;
      return [
        invoice.number,
        invoice.title,
        invoice.description,
        invoice.amount,
      ]
        .join(' ')
        .toLowerCase()
        .includes(needle);
    });
    const billed = invoices.reduce((sum, row) => sum + Number(row.amount), 0);
    const paid = invoices.reduce((sum, row) => sum + Number(row.amountPaid), 0);
    const balance = invoices.reduce(
      (sum, row) => sum + Number(row.balanceDue),
      0,
    );
    const window = this.slicePage(filtered, query.page, query.pageSize);
    return {
      ...window,
      summary: {
        count: invoices.length,
        billed: billed.toFixed(2),
        paid: paid.toFixed(2),
        balance: balance.toFixed(2),
      },
    };
  }

  async readInvoiceFile(
    tenantId: string,
    residentId: string,
    invoiceId: string,
  ): Promise<TenantPortalDocumentFileDto> {
    const invoices = await this.listInvoices(tenantId, residentId);
    const invoice = invoices.find((row) => row.id === invoiceId);
    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }
    const context = await this.statementContext(tenantId, residentId);
    const relatedPayments =
      invoiceId === 'rent'
        ? context.payments.filter((payment) => payment.type !== 'fee')
        : context.payments.filter(
            (payment) => payment.feeLineItemId === invoiceId,
          );
    const pdf = await buildLeaseReceiptPdf({
      tenantName: context.workspace.name,
      receiptNumber: invoice.number,
      documentTitle: 'Invoice',
      numberLabel: 'Invoice No',
      watermarkName: context.workspace.name,
      watermarkLogo: await this.readBrandLogo(context.workspace.branding),
      issuedAt: new Date(invoice.issuedAt),
      unitNumber: context.lease.unit.unitNumber,
      residentName:
        `${context.resident.firstName} ${context.resident.lastName}`.trim(),
      residentEmail: context.resident.email,
      residentPhone: context.resident.phone,
      leaseStart: context.lease.startDate,
      leaseEnd: context.lease.endDate,
      leaseStatus: context.lease.status,
      invoiceLines: [{ description: invoice.title, amount: invoice.amount }],
      paymentLines: relatedPayments.map((payment) => ({
        description: this.paymentLabel(payment.type),
        amount: payment.amount.toString(),
        method: payment.method,
        paidAt: payment.paidAt,
        reference: payment.reference,
      })),
      invoiceTotal: invoice.amount,
      amountPaid: invoice.amountPaid,
      balanceDue: invoice.balanceDue,
    });
    return {
      fileName: `${invoice.number}.pdf`,
      mimeType: 'application/pdf',
      file: pdf.toString('base64'),
    };
  }

  async invoiceDetail(
    tenantId: string,
    residentId: string,
    invoiceId: string,
  ): Promise<TenantPortalInvoiceDetailDto> {
    const invoices = await this.listInvoices(tenantId, residentId);
    const invoice = invoices.find((row) => row.id === invoiceId);
    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }
    const context = await this.statementContext(tenantId, residentId);
    const property = context.lease.unit.building.property;
    const related =
      invoiceId === 'rent'
        ? context.payments.filter((payment) => payment.type !== 'fee')
        : context.payments.filter(
            (payment) => payment.feeLineItemId === invoiceId,
          );
    const profile = context.resident.profile;
    const billAddress = [
      this.jsonText(profile, 'currentAddress'),
      this.jsonText(profile, 'currentCity'),
      this.jsonText(profile, 'currentState'),
    ]
      .filter((part, index, all) => part && all.indexOf(part) === index)
      .join(', ');
    const fromAddress = [property.addressLine1, property.city, property.state]
      .filter((part, index, all) => part && all.indexOf(part) === index)
      .join(', ');
    const workspace = this.toWorkspace(context.workspace);
    return {
      invoice,
      lines: [
        {
          description: `${invoice.title}${invoice.description ? ` · ${invoice.description}` : ''}`,
          quantity: '1',
          unitAmount: invoice.amount,
          amount: invoice.amount,
        },
      ],
      from: {
        name: context.workspace.name,
        email: workspace.supportEmail,
        phone: workspace.supportPhone,
        address: fromAddress || null,
      },
      billTo: {
        name: [
          context.resident.firstName,
          context.resident.middleName,
          context.resident.lastName,
        ]
          .filter(Boolean)
          .join(' '),
        email: context.resident.email,
        phone: context.resident.phone,
        address: billAddress || null,
      },
      propertyName: property.name,
      unitNumber: context.lease.unit.unitNumber,
      payments: related.map((payment) => ({
        reference: payment.reference,
        method: payment.method,
        amount: payment.amount.toString(),
        paidAt: payment.paidAt.toISOString(),
      })),
      onlinePayment: this.paystackKeys(context.workspace.branding) !== null,
    };
  }

  async startInvoicePayment(
    tenantId: string,
    residentId: string,
    invoiceId: string,
    input: TenantPortalInvoicePayInput,
  ): Promise<TenantPortalInvoicePayDto> {
    const detail = await this.invoiceDetail(tenantId, residentId, invoiceId);
    const balance = Number(detail.invoice.balanceDue);
    if (balance <= 0.009) {
      throw new BadRequestException('This invoice is already settled.');
    }
    const amount = input.amount ?? balance;
    if (amount - balance > 0.009) {
      throw new BadRequestException(
        'That amount is higher than the balance due.',
      );
    }
    const context = await this.statementContext(tenantId, residentId);
    const keys = this.paystackKeys(context.workspace.branding);
    if (!keys) {
      throw new BadRequestException(
        'Online payment is not available for this tenancy.',
      );
    }
    if (!detail.billTo.email) {
      throw new BadRequestException(
        'This tenancy needs an email address before paying online.',
      );
    }
    const reference = `INV${randomBytes(6).toString('hex').toUpperCase()}`;
    const initialized = await this.paystackInitialize(keys.secretKey, {
      email: detail.billTo.email,
      amount,
      reference,
      metadata: {
        invoiceId,
        residentId,
        amount: amount.toFixed(2),
      },
    });
    return {
      accessCode: initialized.accessCode,
      reference: initialized.reference,
      publicKey: keys.publicKey,
      email: detail.billTo.email,
      amount: amount.toFixed(2),
    };
  }

  async confirmInvoicePayment(
    tenantId: string,
    residentId: string,
    invoiceId: string,
    input: TenantPortalInvoicePayConfirmInput,
  ): Promise<TenantPortalInvoiceDetailDto> {
    const context = await this.statementContext(tenantId, residentId);
    const existing = await this.prisma.leasePayment.findFirst({
      where: { tenantId, reference: input.reference, deletedAt: null },
    });
    if (existing) {
      if (existing.leaseId !== context.lease.id) {
        throw new BadRequestException(
          'This payment reference is already used.',
        );
      }
      return this.invoiceDetail(tenantId, residentId, invoiceId);
    }
    const keys = this.paystackKeys(context.workspace.branding);
    if (!keys) {
      throw new BadRequestException(
        'Online payment is not available for this tenancy.',
      );
    }
    const verified = await this.paystackVerify(keys.secretKey, input.reference);
    const metadata = verified.metadata ?? {};
    const declared = Number(metadata.amount);
    const paid = Number(verified.amount) / 100;
    if (
      verified.status !== 'success' ||
      verified.currency !== 'NGN' ||
      metadata.invoiceId !== invoiceId ||
      metadata.residentId !== residentId ||
      !Number.isFinite(paid) ||
      Math.abs(paid - declared) > 0.02
    ) {
      throw new BadRequestException('This payment was not completed.');
    }
    const detail = await this.invoiceDetail(tenantId, residentId, invoiceId);
    if (paid - Number(detail.invoice.balanceDue) > 0.02) {
      throw new BadRequestException('This invoice no longer has that balance.');
    }
    await this.prisma.leasePayment.create({
      data: {
        tenantId,
        leaseId: context.lease.id,
        feeLineItemId: invoiceId === 'rent' ? null : invoiceId,
        type: invoiceId === 'rent' ? 'rent' : 'fee',
        amount: paid.toFixed(2),
        method: 'card',
        reference: input.reference,
        notes: `Paid online against ${detail.invoice.number}`,
        paidAt: new Date(),
      },
    });
    return this.invoiceDetail(tenantId, residentId, invoiceId);
  }

  async listMaintenance(
    tenantId: string,
    residentId: string,
  ): Promise<TenantPortalMaintenanceDto[]> {
    await this.requireResident(tenantId, residentId);
    const rows = await this.prisma.maintenanceRequest.findMany({
      where: { tenantId, residentId },
      include: this.maintenanceCardInclude(),
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((row) => this.toMaintenanceDto(row));
  }

  async pageMaintenance(
    tenantId: string,
    residentId: string,
    query: TenantPortalListQuery,
  ): Promise<TenantPortalMaintenancePageDto> {
    await this.requireResident(tenantId, residentId);
    const statuses = [
      'open',
      'in_progress',
      'in_review',
      'resolved',
      'closed',
    ] as const;
    const status = statuses.find((value) => value === query.status);
    const createdAt = this.dateRange(query.from, query.to);
    const where: Prisma.MaintenanceRequestWhereInput = {
      tenantId,
      residentId,
      ...(status ? { status } : {}),
      ...(createdAt ? { createdAt } : {}),
      ...(query.search
        ? {
            OR: [
              { title: { contains: query.search, mode: 'insensitive' } },
              {
                description: { contains: query.search, mode: 'insensitive' },
              },
              { category: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const base = { tenantId, residentId };
    const [total, grouped] = await Promise.all([
      this.prisma.maintenanceRequest.count({ where }),
      this.prisma.maintenanceRequest.groupBy({
        by: ['status'],
        where: base,
        _count: { _all: true },
      }),
    ]);
    const window = this.pageWindow(query.page, query.pageSize, total);
    const rows = await this.prisma.maintenanceRequest.findMany({
      where,
      include: this.maintenanceCardInclude(),
      orderBy: { createdAt: 'desc' },
      skip: window.skip,
      take: window.take,
    });
    const countFor = (value: string) =>
      grouped.find((row) => row.status === value)?._count._all ?? 0;
    const resolved = countFor('resolved') + countFor('closed');
    return {
      items: rows.map((row) => this.toMaintenanceDto(row)),
      page: window.page,
      pageSize: query.pageSize,
      total,
      summary: {
        total: grouped.reduce((sum, row) => sum + row._count._all, 0),
        open: countFor('open'),
        inProgress: countFor('in_progress'),
        inReview: countFor('in_review'),
        resolved,
      },
    };
  }

  async maintenanceBoard(
    tenantId: string,
    search?: string,
  ): Promise<TenantPortalMaintenanceDto[]> {
    const term = search?.trim();
    const rows = await this.prisma.maintenanceRequest.findMany({
      where: {
        tenantId,
        ...(term
          ? {
              OR: [
                { title: { contains: term, mode: 'insensitive' } },
                { category: { contains: term, mode: 'insensitive' } },
                {
                  resident: {
                    OR: [
                      { firstName: { contains: term, mode: 'insensitive' } },
                      { lastName: { contains: term, mode: 'insensitive' } },
                    ],
                  },
                },
                {
                  lease: {
                    unit: {
                      OR: [
                        { unitNumber: { contains: term, mode: 'insensitive' } },
                        {
                          building: {
                            property: {
                              name: { contains: term, mode: 'insensitive' },
                            },
                          },
                        },
                      ],
                    },
                  },
                },
              ],
            }
          : {}),
      },
      include: this.maintenanceCardInclude(),
      orderBy: { updatedAt: 'desc' },
      take: 200,
    });
    return rows.map((row) => this.toMaintenanceDto(row));
  }

  async createMaintenance(
    tenantId: string,
    residentId: string,
    input: TenantPortalMaintenanceRequestInput,
  ): Promise<TenantPortalMaintenanceDto> {
    await this.requireResident(tenantId, residentId);
    const lease = await this.findCurrentLease(tenantId, residentId);
    const row = await this.prisma.maintenanceRequest.create({
      data: {
        tenantId,
        residentId,
        leaseId: lease?.id ?? null,
        title: input.title.trim(),
        category: input.category,
        description: input.description.trim(),
        priority: input.priority,
      },
    });
    await this.prisma.maintenanceMessage.create({
      data: {
        tenantId,
        requestId: row.id,
        author: 'resident',
        body: input.description.trim(),
      },
    });
    return this.toMaintenanceDto(row);
  }

  async maintenanceThread(
    tenantId: string,
    residentId: string,
    requestId: string,
  ): Promise<TenantPortalMaintenanceDetailDto> {
    const row = await this.prisma.maintenanceRequest.findFirst({
      where: { id: requestId, tenantId, residentId },
      include: {
        resident: { select: { firstName: true, lastName: true } },
        messages: { orderBy: { createdAt: 'asc' } },
      },
    });
    if (!row) {
      throw new NotFoundException('Maintenance request not found');
    }
    return this.toMaintenanceDetail(row);
  }

  async addMaintenanceMessage(
    tenantId: string,
    residentId: string,
    requestId: string,
    author: 'resident' | 'staff',
    input: MaintenanceMessageInput,
  ): Promise<TenantPortalMaintenanceDetailDto> {
    const existing = await this.prisma.maintenanceRequest.findFirst({
      where: { id: requestId, tenantId, residentId },
    });
    if (!existing) {
      throw new NotFoundException('Maintenance request not found');
    }
    if (existing.status === 'resolved' || existing.status === 'closed') {
      throw new BadRequestException(
        'This request is finished. The property manager closes it, and the conversation stops there.',
      );
    }
    await this.prisma.maintenanceMessage.create({
      data: {
        tenantId,
        requestId,
        author,
        body: input.body.trim(),
      },
    });
    return this.maintenanceThread(tenantId, residentId, requestId);
  }

  async listSchedules(
    tenantId: string,
    residentId?: string,
  ): Promise<MaintenanceScheduleDto[]> {
    if (residentId) await this.requireResident(tenantId, residentId);
    const rows = await this.prisma.maintenanceSchedule.findMany({
      where: { tenantId, ...(residentId ? { residentId } : {}) },
      include: this.scheduleCardInclude(),
      orderBy: [{ active: 'desc' }, { nextDueOn: 'asc' }],
    });
    return rows.map((row) => this.toScheduleDto(row));
  }

  async createSchedule(
    tenantId: string,
    input: MaintenanceScheduleInput,
  ): Promise<MaintenanceScheduleDto> {
    await this.requireResident(tenantId, input.residentId);
    const lease = await this.findCurrentLease(tenantId, input.residentId);
    const row = await this.prisma.maintenanceSchedule.create({
      data: {
        tenantId,
        residentId: input.residentId,
        leaseId: lease?.id ?? null,
        title: input.title.trim(),
        category: input.category,
        description: input.description?.trim() ?? '',
        priority: input.priority,
        frequency: input.frequency,
        nextDueOn: new Date(`${input.nextDueOn}T00:00:00.000Z`),
      },
      include: this.scheduleCardInclude(),
    });
    return this.toScheduleDto(row);
  }

  async updateSchedule(
    tenantId: string,
    scheduleId: string,
    input: UpdateMaintenanceScheduleInput,
  ): Promise<MaintenanceScheduleDto> {
    const existing = await this.prisma.maintenanceSchedule.findFirst({
      where: { id: scheduleId, tenantId },
    });
    if (!existing) {
      throw new NotFoundException('Recurring maintenance was not found');
    }
    const row = await this.prisma.maintenanceSchedule.update({
      where: { id: existing.id },
      data: { active: input.active },
      include: this.scheduleCardInclude(),
    });
    return this.toScheduleDto(row);
  }

  async updateMaintenanceStatus(
    tenantId: string,
    residentId: string,
    requestId: string,
    input: UpdateMaintenanceRequestInput,
  ): Promise<TenantPortalMaintenanceDto> {
    const existing = await this.prisma.maintenanceRequest.findFirst({
      where: { id: requestId, tenantId, residentId },
    });
    if (!existing) {
      throw new NotFoundException('Maintenance request not found');
    }
    const row = await this.prisma.maintenanceRequest.update({
      where: { id: existing.id },
      data: { status: input.status },
    });
    return this.toMaintenanceDto(row);
  }

  async changePassword(
    tenantId: string,
    residentId: string,
    input: TenantPortalChangePasswordInput,
  ) {
    const access = await this.prisma.residentPortalAccess.findFirst({
      where: { tenantId, residentId, enabled: true },
    });
    if (!access) {
      throw new BadRequestException('Portal access is not enabled');
    }
    const valid = await this.passwords.compare(
      input.currentPassword,
      access.passwordHash,
    );
    if (!valid) {
      throw new UnauthorizedException('Current password is incorrect');
    }
    await this.prisma.residentPortalAccess.update({
      where: { id: access.id },
      data: { passwordHash: await this.passwords.hash(input.newPassword) },
    });
    await this.recordActivity(tenantId, residentId, 'password_changed');
    return { success: true };
  }

  async requestRenewal(
    tenantId: string,
    residentId: string,
    input: TenantPortalRenewalRequestInput,
  ): Promise<LeaseRenewalRequestDto> {
    const lease = await this.requireOwnedLease(
      tenantId,
      residentId,
      input.leaseId,
    );
    if (lease.status !== 'active') {
      throw new BadRequestException(
        'Only an active lease can be renewed from the portal',
      );
    }

    const existing = await this.prisma.leaseRenewalRequest.findFirst({
      where: {
        tenantId,
        leaseId: lease.id,
        residentId,
        status: 'pending',
      },
    });
    if (existing) {
      throw new BadRequestException(
        'A renewal request is already pending for this lease',
      );
    }

    const created = await this.prisma.leaseRenewalRequest.create({
      data: {
        tenantId,
        leaseId: lease.id,
        residentId,
        requestedTermMonths: input.requestedTermMonths,
        message: input.message || null,
      },
      include: this.renewalInclude(),
    });
    return this.toRenewalDto(created);
  }

  async listMyRenewals(tenantId: string, residentId: string) {
    const rows = await this.prisma.leaseRenewalRequest.findMany({
      where: { tenantId, residentId },
      include: this.renewalInclude(),
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((row) => this.toRenewalDto(row));
  }

  async pageRenewals(
    tenantId: string,
    residentId: string,
    query: TenantPortalListQuery,
  ): Promise<TenantPortalRenewalPageDto> {
    const statuses = ['pending', 'approved', 'declined', 'cancelled'] as const;
    const status = statuses.find((value) => value === query.status);
    const createdAt = this.dateRange(query.from, query.to);
    const where: Prisma.LeaseRenewalRequestWhereInput = {
      tenantId,
      residentId,
      ...(status ? { status } : {}),
      ...(createdAt ? { createdAt } : {}),
      ...(query.search
        ? {
            OR: [
              { message: { contains: query.search, mode: 'insensitive' } },
              { reviewNote: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const base = { tenantId, residentId };
    const [total, grouped] = await Promise.all([
      this.prisma.leaseRenewalRequest.count({ where }),
      this.prisma.leaseRenewalRequest.groupBy({
        by: ['status'],
        where: base,
        _count: { _all: true },
      }),
    ]);
    const window = this.pageWindow(query.page, query.pageSize, total);
    const rows = await this.prisma.leaseRenewalRequest.findMany({
      where,
      include: this.renewalInclude(),
      orderBy: { createdAt: 'desc' },
      skip: window.skip,
      take: window.take,
    });
    const countFor = (value: string) =>
      grouped.find((row) => row.status === value)?._count._all ?? 0;
    return {
      items: rows.map((row) => this.toRenewalDto(row)),
      page: window.page,
      pageSize: query.pageSize,
      total,
      summary: {
        total: grouped.reduce((sum, row) => sum + row._count._all, 0),
        pending: countFor('pending'),
        approved: countFor('approved'),
        declined: countFor('declined'),
      },
    };
  }

  async getPortalStatus(
    tenantId: string,
    residentId: string,
  ): Promise<ResidentPortalInviteDto> {
    const resident = await this.requireResident(tenantId, residentId);
    const access = await this.prisma.residentPortalAccess.findFirst({
      where: { tenantId, residentId },
    });
    return {
      portalEnabled: Boolean(access?.enabled),
      portalCode: resident.portalCode,
      lastLoginAt: access?.lastLoginAt?.toISOString() ?? null,
      loginPath: '/portal/login',
    };
  }

  async enablePortal(
    tenantId: string,
    residentId: string,
    input: EnableResidentPortalInput,
  ): Promise<ResidentPortalInviteDto> {
    const resident = await this.requireResident(tenantId, residentId);
    const temporaryPassword =
      input.password?.trim() || this.generateTemporaryPassword();
    const passwordHash = await this.passwords.hash(temporaryPassword);

    const access = await this.prisma.residentPortalAccess.upsert({
      where: { residentId },
      create: {
        tenantId,
        residentId,
        passwordHash,
        enabled: true,
        invitedAt: new Date(),
      },
      update: {
        passwordHash,
        enabled: true,
        invitedAt: new Date(),
      },
    });

    return {
      portalEnabled: true,
      portalCode: resident.portalCode,
      lastLoginAt: access.lastLoginAt?.toISOString() ?? null,
      temporaryPassword,
      loginPath: '/portal/login',
    };
  }

  async disablePortal(tenantId: string, residentId: string) {
    await this.requireResident(tenantId, residentId);
    await this.prisma.residentPortalAccess.updateMany({
      where: { tenantId, residentId },
      data: { enabled: false },
    });
    return this.getPortalStatus(tenantId, residentId);
  }

  async listRenewalRequests(tenantId: string, status?: string) {
    const rows = await this.prisma.leaseRenewalRequest.findMany({
      where: {
        tenantId,
        ...(status ? { status: status as never } : {}),
      },
      include: this.renewalInclude(),
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return rows.map((row) => this.toRenewalDto(row));
  }

  async approveRenewal(
    tenantId: string,
    requestId: string,
    note?: string,
  ): Promise<LeaseRenewalRequestDto> {
    const request = await this.requirePendingRequest(tenantId, requestId);
    const lease = await this.prisma.lease.findFirst({
      where: { id: request.leaseId, tenantId, deletedAt: null },
    });
    if (!lease) {
      throw new NotFoundException('Lease not found');
    }

    const base =
      lease.endDate && lease.endDate > new Date() ? lease.endDate : new Date();
    const nextEnd = new Date(base);
    nextEnd.setMonth(nextEnd.getMonth() + request.requestedTermMonths);

    await this.prisma.$transaction([
      this.prisma.lease.update({
        where: { id: lease.id },
        data: {
          endDate: nextEnd,
          status: 'active',
        },
      }),
      this.prisma.leaseRenewalRequest.update({
        where: { id: request.id },
        data: {
          status: 'approved',
          reviewedAt: new Date(),
          reviewNote: note || null,
        },
      }),
    ]);

    const updated = await this.prisma.leaseRenewalRequest.findFirstOrThrow({
      where: { id: request.id },
      include: this.renewalInclude(),
    });
    return this.toRenewalDto(updated);
  }

  async declineRenewal(
    tenantId: string,
    requestId: string,
    note?: string,
  ): Promise<LeaseRenewalRequestDto> {
    const request = await this.requirePendingRequest(tenantId, requestId);
    const updated = await this.prisma.leaseRenewalRequest.update({
      where: { id: request.id },
      data: {
        status: 'declined',
        reviewedAt: new Date(),
        reviewNote: note || null,
      },
      include: this.renewalInclude(),
    });
    return this.toRenewalDto(updated);
  }

  async pageDocuments(
    tenantId: string,
    residentId: string,
    query: TenantPortalListQuery,
  ): Promise<TenantPortalDocumentPageDto> {
    await this.requireResident(tenantId, residentId);
    const base = { tenantId, residentId };
    const createdAt = this.dateRange(query.from, query.to);
    const where: Prisma.ResidentDocumentWhereInput = {
      ...base,
      ...(createdAt ? { createdAt } : {}),
      ...this.documentKind(query.status),
      ...this.documentSearch(query.search),
    };
    const [total, count, pdfCount, imageCount, latest] = await Promise.all([
      this.prisma.residentDocument.count({ where }),
      this.prisma.residentDocument.count({ where: base }),
      this.prisma.residentDocument.count({
        where: { ...base, mimeType: 'application/pdf' },
      }),
      this.prisma.residentDocument.count({
        where: { ...base, mimeType: { startsWith: 'image/' } },
      }),
      this.prisma.residentDocument.findFirst({
        where: base,
        orderBy: { createdAt: 'desc' },
        select: { createdAt: true },
      }),
    ]);
    const window = this.pageWindow(query.page, query.pageSize, total);
    const rows = await this.prisma.residentDocument.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: window.skip,
      take: window.take,
    });
    return {
      items: rows.map((row) => this.toDocumentDto(row)),
      page: window.page,
      pageSize: query.pageSize,
      total,
      summary: {
        count,
        pdfCount,
        imageCount,
        latestCreatedAt: latest?.createdAt.toISOString() ?? null,
      },
    };
  }

  async listDocuments(
    tenantId: string,
    residentId: string,
  ): Promise<TenantPortalDocumentDto[]> {
    const rows = await this.prisma.residentDocument.findMany({
      where: { tenantId, residentId },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((row) => this.toDocumentDto(row));
  }

  async listCalendar(
    tenantId: string,
    residentId: string,
  ): Promise<TenantPortalCalendarEventDto[]> {
    await this.requireResident(tenantId, residentId);
    const [lease, settings, invoices, maintenance, documents, activities] =
      await Promise.all([
        this.findCurrentLease(tenantId, residentId),
        this.prisma.tenancySettings.findUnique({ where: { tenantId } }),
        this.listInvoices(tenantId, residentId),
        this.listMaintenance(tenantId, residentId),
        this.listDocuments(tenantId, residentId),
        this.prisma.residentPortalActivity.findMany({
          where: { tenantId, residentId },
          orderBy: { createdAt: 'desc' },
          take: 120,
        }),
      ]);
    const events: TenantPortalCalendarEventDto[] = [];
    if (lease) {
      const unit = `Unit ${lease.unit.unitNumber}`;
      const property = lease.unit.building.property.name;
      events.push({
        id: `lease-start-${lease.id}`,
        kind: 'lease',
        occurredAt: lease.startDate.toISOString(),
        title: 'Lease started',
        detail: `${unit} at ${property}`,
      });
      events.push({
        id: `rent-due-${lease.id}`,
        kind: 'rent_due',
        occurredAt: lease.startDate.toISOString(),
        title: 'Rent due',
        detail: `Annual rent of ${this.money(lease.rentAmount.toString())} was due when this term started`,
      });
      if (lease.endDate) {
        events.push({
          id: `lease-end-${lease.id}`,
          kind: 'lease',
          occurredAt: lease.endDate.toISOString(),
          title: 'Lease ends',
          detail: `${unit}. The occupancy closes on this date unless it is extended`,
        });
        const noticeDays = settings?.noticePeriodDays ?? 30;
        const notice = new Date(lease.endDate);
        notice.setUTCDate(notice.getUTCDate() - noticeDays);
        events.push({
          id: `notice-${lease.id}`,
          kind: 'notice',
          occurredAt: notice.toISOString(),
          title: 'Notice period opens',
          detail: `${noticeDays} days before the lease ends`,
        });
        const next = new Date(lease.endDate);
        next.setUTCDate(next.getUTCDate() + 1);
        events.push({
          id: `rent-next-${lease.id}`,
          kind: 'rent_due',
          occurredAt: next.toISOString(),
          title: 'Next rent due',
          detail: `The following term would start the day after ${unit} ends`,
        });
      }
      const payments = await this.listPayments(tenantId, residentId, lease.id);
      for (const payment of payments) {
        events.push({
          id: `payment-${payment.id}`,
          kind: 'payment',
          occurredAt: payment.paidAt,
          title: 'Payment recorded',
          detail: `${this.paymentLabel(payment.type)} of ${this.money(payment.amount)} by ${payment.method.replace(/_/g, ' ')}${payment.reference ? ` · ${payment.reference}` : ''}`,
        });
      }
    }
    for (const invoice of invoices) {
      events.push({
        id: `invoice-${invoice.id}`,
        kind: 'invoice',
        occurredAt: invoice.issuedAt,
        title: 'Invoice issued',
        detail: `${invoice.number} · ${invoice.title} · ${this.money(invoice.amount)} · ${invoice.status}`,
      });
    }
    for (const request of maintenance) {
      events.push({
        id: `maintenance-${request.id}`,
        kind: 'maintenance',
        occurredAt: request.createdAt,
        title: 'Maintenance request sent',
        detail: `${request.title} · ${request.category} · ${request.status.replace(/_/g, ' ')}. ${request.description}`,
      });
    }
    for (const document of documents) {
      events.push({
        id: `document-${document.id}`,
        kind: 'document',
        occurredAt: document.createdAt,
        title: 'Document shared',
        detail: `${document.title} · ${document.fileName}`,
      });
    }
    for (const activity of activities) {
      events.push(
        this.toActivityEvent(activity.kind, activity.id, activity.createdAt),
      );
    }
    return events.sort(
      (left, right) =>
        new Date(right.occurredAt).getTime() -
        new Date(left.occurredAt).getTime(),
    );
  }

  async readDocument(
    tenantId: string,
    residentId: string,
    documentId: string,
  ): Promise<TenantPortalDocumentFileDto> {
    const row = await this.prisma.residentDocument.findFirst({
      where: { id: documentId, tenantId, residentId },
    });
    if (!row) {
      throw new NotFoundException('Document not found');
    }
    const bytes = await this.readDocumentBytes(row.filePath);
    return {
      fileName: row.fileName,
      mimeType: row.mimeType,
      file: bytes.toString('base64'),
    };
  }

  private toDocumentDto(row: {
    id: string;
    title: string;
    fileName: string;
    mimeType: string;
    fileSize: number;
    createdAt: Date;
  }): TenantPortalDocumentDto {
    return {
      id: row.id,
      title: row.title,
      fileName: row.fileName,
      mimeType: row.mimeType,
      fileSize: row.fileSize,
      createdAt: row.createdAt.toISOString(),
    };
  }

  private async readDocumentBytes(filePath: string): Promise<Buffer> {
    if (filePath.startsWith('s3:')) {
      return this.objectStorage.getObjectBuffer(filePath);
    }
    const root = path.resolve(process.cwd(), 'uploads');
    const resolved = path.resolve(root, filePath);
    if (resolved !== root && !resolved.startsWith(`${root}${path.sep}`)) {
      throw new NotFoundException('Document not found');
    }
    try {
      return await readFile(resolved);
    } catch {
      throw new NotFoundException('Document file is unavailable');
    }
  }

  private generateTemporaryPassword() {
    return `Tp${randomBytes(4).toString('hex')}9a`;
  }

  private async requireWorkspace(tenantId: string) {
    const workspace = await this.prisma.tenant.findFirst({
      where: { id: tenantId, deletedAt: null },
    });
    if (!workspace) {
      throw new NotFoundException('Workspace not found');
    }
    return workspace;
  }

  private async requireResident(tenantId: string, residentId: string) {
    const resident = await this.prisma.resident.findFirst({
      where: { id: residentId, tenantId, deletedAt: null },
    });
    if (!resident) {
      throw new NotFoundException('Tenant record not found');
    }
    return resident;
  }

  private async requireOwnedLease(
    tenantId: string,
    residentId: string,
    leaseId: string,
  ) {
    const lease = await this.prisma.lease.findFirst({
      where: { id: leaseId, tenantId, residentId, deletedAt: null },
      include: this.leaseInclude(),
    });
    if (!lease) {
      throw new NotFoundException('Lease not found');
    }
    return lease;
  }

  private async requirePendingRequest(tenantId: string, requestId: string) {
    const request = await this.prisma.leaseRenewalRequest.findFirst({
      where: { id: requestId, tenantId },
    });
    if (!request) {
      throw new NotFoundException('Renewal request not found');
    }
    if (request.status !== 'pending') {
      throw new BadRequestException(
        'This renewal request has already been reviewed',
      );
    }
    return request;
  }

  private async findCurrentLease(tenantId: string, residentId: string) {
    return this.prisma.lease.findFirst({
      where: {
        tenantId,
        residentId,
        deletedAt: null,
        status: { in: ['active', 'expired'] },
      },
      include: this.leaseInclude(),
      orderBy: [{ status: 'asc' }, { endDate: 'desc' }],
    });
  }

  private leaseInclude() {
    return {
      unit: {
        include: {
          building: {
            include: {
              property: {
                include: {
                  images: {
                    orderBy: [
                      { isPrimary: 'desc' as const },
                      { sortOrder: 'asc' as const },
                    ],
                  },
                },
              },
            },
          },
        },
      },
      payments: {
        where: { deletedAt: null },
        select: { type: true, amount: true, deletedAt: true },
      },
      feeLineItems: true,
    };
  }

  private renewalInclude() {
    return {
      resident: { select: { firstName: true, lastName: true } },
      lease: {
        select: {
          endDate: true,
          unit: {
            select: {
              unitNumber: true,
              building: { select: { property: { select: { name: true } } } },
            },
          },
        },
      },
    } as const;
  }

  private toWorkspace(tenant: {
    slug: string;
    name: string;
    branding: Prisma.JsonValue;
    config: Prisma.JsonValue;
  }): TenantPortalWorkspaceDto {
    const branding =
      tenant.branding &&
      typeof tenant.branding === 'object' &&
      !Array.isArray(tenant.branding)
        ? (tenant.branding as Record<string, unknown>)
        : {};
    const config =
      tenant.config &&
      typeof tenant.config === 'object' &&
      !Array.isArray(tenant.config)
        ? (tenant.config as Record<string, unknown>)
        : {};
    const profile =
      config.profile &&
      typeof config.profile === 'object' &&
      !Array.isArray(config.profile)
        ? (config.profile as Record<string, unknown>)
        : {};

    return {
      slug: tenant.slug,
      name: tenant.name,
      logoUrl: typeof branding.logoUrl === 'string' ? branding.logoUrl : null,
      supportEmail:
        typeof profile.supportEmail === 'string' ? profile.supportEmail : null,
      supportPhone:
        typeof profile.supportPhone === 'string' ? profile.supportPhone : null,
    };
  }

  private toResidentDto(resident: {
    id: string;
    portalCode: string;
    firstName: string;
    middleName: string | null;
    lastName: string;
    email: string | null;
    phone: string | null;
    alternatePhone: string | null;
    profile: Prisma.JsonValue;
  }): TenantPortalResidentDto {
    return {
      id: resident.id,
      portalCode: resident.portalCode,
      firstName: resident.firstName,
      middleName: resident.middleName,
      lastName: resident.lastName,
      email: resident.email,
      phone: resident.phone,
      alternatePhone: resident.alternatePhone,
      profile: this.toPortalProfile(resident.profile),
    };
  }

  private async recordActivity(
    tenantId: string,
    residentId: string,
    kind: 'login' | 'logout' | 'password_changed',
  ) {
    await this.prisma.residentPortalActivity.create({
      data: { tenantId, residentId, kind },
    });
  }

  private toActivityEvent(
    kind: 'login' | 'logout' | 'password_changed',
    id: string,
    createdAt: Date,
  ): TenantPortalCalendarEventDto {
    if (kind === 'logout') {
      return {
        id: `activity-${id}`,
        kind: 'logout',
        occurredAt: createdAt.toISOString(),
        title: 'Signed out',
        detail: 'You left the tenant desk',
      };
    }
    if (kind === 'password_changed') {
      return {
        id: `activity-${id}`,
        kind: 'password',
        occurredAt: createdAt.toISOString(),
        title: 'Password changed',
        detail: 'The sign-in password for this desk was updated',
      };
    }
    return {
      id: `activity-${id}`,
      kind: 'login',
      occurredAt: createdAt.toISOString(),
      title: 'Signed in',
      detail: 'You opened the tenant desk',
    };
  }

  /** Formats a stored amount in naira. */
  private money(amount: string) {
    const value = Number(amount);
    if (!Number.isFinite(value)) return amount;
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      maximumFractionDigits: 0,
    }).format(value);
  }

  private readProfile(value: Prisma.JsonValue) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    return { ...(value as Record<string, unknown>) };
  }

  private documentKind(status?: string): Prisma.ResidentDocumentWhereInput {
    if (status === 'pdf') return { mimeType: 'application/pdf' };
    if (status === 'image') return { mimeType: { startsWith: 'image/' } };
    if (status === 'other') {
      return {
        NOT: {
          OR: [
            { mimeType: 'application/pdf' },
            { mimeType: { startsWith: 'image/' } },
          ],
        },
      };
    }
    return {};
  }

  private documentSearch(search?: string): Prisma.ResidentDocumentWhereInput {
    if (!search) return {};
    return {
      OR: [
        { title: { contains: search, mode: 'insensitive' } },
        { fileName: { contains: search, mode: 'insensitive' } },
      ],
    };
  }

  private toPortalProfile(
    value: Prisma.JsonValue,
  ): TenantPortalResidentDto['profile'] {
    const profile = this.readProfile(value);
    const text = (key: string) =>
      typeof profile[key] === 'string' ? (profile[key] as string) : null;
    const contact = (key: string) => {
      const row = profile[key];
      if (!row || typeof row !== 'object' || Array.isArray(row)) return null;
      const person = row as Record<string, unknown>;
      const fullName =
        typeof person.fullName === 'string' ? person.fullName : '';
      const phone = typeof person.phone === 'string' ? person.phone : '';
      if (!fullName && !phone) return null;
      return {
        fullName,
        relationship:
          typeof person.relationship === 'string' ? person.relationship : null,
        phone,
        address: typeof person.address === 'string' ? person.address : null,
      };
    };
    const guarantor = profile.guarantor;
    const occupants = Number(profile.numberOfOccupants);
    return {
      dateOfBirth: text('dateOfBirth'),
      gender: text('gender') as TenantPortalResidentDto['profile']['gender'],
      maritalStatus: text(
        'maritalStatus',
      ) as TenantPortalResidentDto['profile']['maritalStatus'],
      nationality: text('nationality'),
      stateOfOrigin: text('stateOfOrigin'),
      lga: text('lga'),
      currentAddress: text('currentAddress'),
      currentCity: text('currentCity'),
      currentState: text('currentState'),
      idType: text('idType') as TenantPortalResidentDto['profile']['idType'],
      idNumber: text('idNumber'),
      occupation: text('occupation'),
      employerName: text('employerName'),
      employerAddress: text('employerAddress'),
      numberOfOccupants:
        Number.isFinite(occupants) && occupants > 0 ? occupants : null,
      nextOfKin: contact('nextOfKin'),
      emergencyContact: contact('emergencyContact'),
      previousLandlord: contact('previousLandlord'),
      guarantor:
        guarantor && typeof guarantor === 'object' && !Array.isArray(guarantor)
          ? {
              fullName:
                typeof (guarantor as Record<string, unknown>).fullName ===
                'string'
                  ? ((guarantor as Record<string, unknown>).fullName as string)
                  : '',
              phone:
                typeof (guarantor as Record<string, unknown>).phone === 'string'
                  ? ((guarantor as Record<string, unknown>).phone as string)
                  : '',
              address:
                typeof (guarantor as Record<string, unknown>).address ===
                'string'
                  ? ((guarantor as Record<string, unknown>).address as string)
                  : null,
              occupation:
                typeof (guarantor as Record<string, unknown>).occupation ===
                'string'
                  ? ((guarantor as Record<string, unknown>)
                      .occupation as string)
                  : null,
            }
          : null,
    };
  }

  private toLeaseDto(lease: PortalLeaseRow): TenantPortalLeaseDto {
    const totals = this.paymentTotals(lease);
    const end = lease.endDate;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const daysRemaining = end
      ? Math.ceil((end.getTime() - today.getTime()) / (24 * 60 * 60 * 1000))
      : null;
    const property = lease.unit.building.property;
    const address = [property.addressLine1, property.city, property.state]
      .filter((part, index, all) => part && all.indexOf(part) === index)
      .join(', ');
    const copy = this.descriptionParts(property.description);
    const bathrooms =
      lease.unit.bathrooms?.toString() ??
      property.bathrooms?.toString() ??
      null;
    const area = lease.unit.sqft
      ? String(lease.unit.sqft)
      : (property.areaSqft?.toString() ?? null);
    const images = (property.images ?? []).map((image) => ({
      id: image.id,
      url: this.objectStorage.resolveFileUrl(image.filePath, 'properties'),
      fileName: image.fileName,
    }));

    return {
      id: lease.id,
      status: lease.status as TenantPortalLeaseDto['status'],
      startDate: lease.startDate.toISOString().slice(0, 10),
      endDate: lease.endDate?.toISOString().slice(0, 10) ?? null,
      rentAmount: lease.rentAmount.toString(),
      amountPaid: totals.amountPaid,
      balanceDue: totals.balanceDue,
      rentPaid: totals.rentPaid,
      daysRemaining,
      unitNumber: lease.unit.unitNumber,
      floor: lease.unit.floor,
      bedrooms: lease.unit.bedrooms ?? property.bedrooms,
      bathrooms,
      areaSqft: area,
      yearBuilt: property.yearBuilt,
      buildingName: lease.unit.building.name,
      propertyId: property.id,
      propertyName: property.name,
      propertyAddress: address || null,
      propertyImageUrl: images[0]?.url ?? null,
      description: copy.description,
      features: copy.features,
      kind: property.kind,
      category: property.category,
      amenities: this.amenityList(property.amenities),
      images,
    };
  }

  private descriptionParts(html: string | null) {
    if (!html) return { description: null, features: [] as string[] };
    const features = [...html.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)]
      .map((match) => this.stripTags(match[1] ?? ''))
      .filter(Boolean);
    const paragraph = html.match(/<p[^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? html;
    const description = this.stripTags(paragraph);
    return { description: description || null, features };
  }

  private stripTags(value: string) {
    return value
      .replace(/<[^>]+>/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&nbsp;/g, ' ')
      .replace(/&#39;/g, "'")
      .replace(/\s+/g, ' ')
      .trim();
  }

  private paystackKeys(branding: Prisma.JsonValue) {
    if (!branding || typeof branding !== 'object' || Array.isArray(branding)) {
      return null;
    }
    const payments = (branding as Record<string, unknown>).payments;
    if (!payments || typeof payments !== 'object' || Array.isArray(payments)) {
      return null;
    }
    const record = payments as Record<string, unknown>;
    const publicKey =
      typeof record.paystackPublicKey === 'string'
        ? record.paystackPublicKey.trim()
        : '';
    const secretKey =
      typeof record.paystackSecretKey === 'string'
        ? record.paystackSecretKey.trim()
        : '';
    if (!publicKey || !secretKey) return null;
    return { publicKey, secretKey };
  }

  private async paystackInitialize(
    secretKey: string,
    params: {
      email: string;
      amount: number;
      reference: string;
      metadata: Record<string, string>;
    },
  ) {
    const data = await this.paystackRequest<{
      reference: string;
      access_code: string;
    }>(secretKey, '/transaction/initialize', {
      method: 'POST',
      body: JSON.stringify({
        email: params.email,
        amount: Math.round(params.amount * 100),
        currency: 'NGN',
        reference: params.reference,
        metadata: params.metadata,
      }),
    });
    return { reference: data.reference, accessCode: data.access_code };
  }

  private async paystackVerify(secretKey: string, reference: string) {
    return this.paystackRequest<{
      status: string;
      reference: string;
      amount: number;
      currency: string;
      metadata?: Record<string, unknown>;
    }>(secretKey, `/transaction/verify/${encodeURIComponent(reference)}`, {
      method: 'GET',
    });
  }

  private async paystackRequest<T>(
    secretKey: string,
    requestPath: string,
    init: RequestInit,
  ): Promise<T> {
    const response = await fetch(`https://api.paystack.co${requestPath}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/json',
      },
    });
    const json = (await response.json()) as {
      status: boolean;
      message: string;
      data: T;
    };
    if (!response.ok || !json.status) {
      throw new BadGatewayException(
        json.message || 'Online payment could not be started.',
      );
    }
    return json.data;
  }

  private jsonText(value: Prisma.JsonValue | null | undefined, key: string) {
    if (!value || typeof value !== 'object' || Array.isArray(value))
      return null;
    const field = (value as Record<string, unknown>)[key];
    return typeof field === 'string' && field.trim() ? field.trim() : null;
  }

  private amenityList(value: Prisma.JsonValue) {
    if (!Array.isArray(value)) return [];
    return value.filter(
      (item): item is string =>
        typeof item === 'string' && item.trim().length > 0,
    );
  }

  private async statementContext(tenantId: string, residentId: string) {
    const lease = await this.findCurrentLease(tenantId, residentId);
    if (!lease) {
      throw new NotFoundException('Lease not found');
    }
    const [resident, workspace, payments, fees] = await Promise.all([
      this.requireResident(tenantId, residentId),
      this.requireWorkspace(tenantId),
      this.prisma.leasePayment.findMany({
        where: { tenantId, leaseId: lease.id, deletedAt: null },
        orderBy: { paidAt: 'asc' },
      }),
      this.prisma.leaseFeeLineItem.findMany({
        where: { tenantId, leaseId: lease.id },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      }),
    ]);
    return { lease, resident, workspace, payments, fees };
  }

  private toPaymentDto(row: {
    id: string;
    leaseId: string;
    type: string;
    amount: Prisma.Decimal;
    method: string;
    reference: string | null;
    notes: string | null;
    paidAt: Date;
    postedToGl: boolean;
  }): LeasePaymentDto {
    return {
      id: row.id,
      leaseId: row.leaseId,
      type: row.type as LeasePaymentDto['type'],
      amount: row.amount.toString(),
      method: row.method as LeasePaymentDto['method'],
      reference: row.reference,
      notes: row.notes,
      paidAt: row.paidAt.toISOString(),
      postedToGl: row.postedToGl,
    };
  }

  private toInvoice(
    id: string,
    number: string,
    title: string,
    description: string,
    amount: number,
    paid: number,
    issuedAt: Date,
  ): TenantPortalInvoiceDto {
    const applied = Math.min(Math.max(paid, 0), Math.max(amount, 0));
    const balance = Math.max(0, amount - applied);
    const status =
      amount > 0 && balance <= 0.009
        ? 'paid'
        : applied > 0.009
          ? 'partial'
          : 'due';
    return {
      id,
      number,
      title,
      description,
      amount: amount.toFixed(2),
      amountPaid: applied.toFixed(2),
      balanceDue: balance.toFixed(2),
      status,
      issuedAt: issuedAt.toISOString(),
    };
  }

  private toMaintenanceDetail(row: {
    id: string;
    residentId: string;
    title: string;
    category: string;
    description: string;
    priority: string;
    status: string;
    createdAt: Date;
    updatedAt: Date;
    resident: { firstName: string; lastName: string };
    messages: {
      id: string;
      author: 'resident' | 'staff';
      body: string;
      createdAt: Date;
    }[];
  }): TenantPortalMaintenanceDetailDto {
    const residentName = [row.resident.firstName, row.resident.lastName]
      .filter(Boolean)
      .join(' ');
    const messages = row.messages.map((message) => ({
      id: message.id,
      author: message.author,
      authorName:
        message.author === 'staff' ? 'Property manager' : residentName,
      body: message.body,
      createdAt: message.createdAt.toISOString(),
    }));
    if (messages.length === 0) {
      messages.push({
        id: `opening-${row.id}`,
        author: 'resident',
        authorName: residentName,
        body: row.description,
        createdAt: row.createdAt.toISOString(),
      });
    }
    return { request: this.toMaintenanceDto(row), messages };
  }

  private maintenanceCardInclude() {
    return {
      _count: { select: { messages: true } },
      resident: { select: { firstName: true, lastName: true } },
      lease: {
        select: {
          unit: {
            select: {
              unitNumber: true,
              building: { select: { property: { select: { name: true } } } },
            },
          },
        },
      },
    };
  }

  private scheduleCardInclude() {
    return {
      resident: { select: { firstName: true, lastName: true } },
      lease: {
        select: {
          unit: {
            select: {
              unitNumber: true,
              building: { select: { property: { select: { name: true } } } },
            },
          },
        },
      },
    };
  }

  private placeLabel(
    lease:
      | {
          unit: {
            unitNumber: string;
            building: { property: { name: string } };
          };
        }
      | null
      | undefined,
  ) {
    if (!lease) return 'Unit not recorded';
    return lease.unit.building.property.name || `Unit ${lease.unit.unitNumber}`;
  }

  private toScheduleDto(row: {
    id: string;
    residentId: string;
    title: string;
    category: string;
    description: string;
    priority: string;
    frequency: string;
    nextDueOn: Date;
    active: boolean;
    resident: { firstName: string; lastName: string };
    lease: {
      unit: {
        unitNumber: string;
        building: { property: { name: string } };
      };
    } | null;
  }): MaintenanceScheduleDto {
    return {
      id: row.id,
      residentId: row.residentId,
      residentName: [row.resident.firstName, row.resident.lastName]
        .filter(Boolean)
        .join(' '),
      place: this.placeLabel(row.lease),
      title: row.title,
      category: row.category,
      description: row.description,
      priority: row.priority as MaintenanceScheduleDto['priority'],
      frequency: row.frequency as MaintenanceScheduleDto['frequency'],
      nextDueOn: row.nextDueOn.toISOString().slice(0, 10),
      active: row.active,
    };
  }

  private toMaintenanceDto(row: {
    id: string;
    residentId: string;
    title: string;
    category: string;
    description: string;
    priority: string;
    status: string;
    createdAt: Date;
    updatedAt: Date;
    _count?: { messages: number };
    resident?: { firstName: string; lastName: string };
    lease?: {
      unit: {
        unitNumber: string;
        building: { property: { name: string } };
      };
    } | null;
  }): TenantPortalMaintenanceDto {
    return {
      id: row.id,
      residentId: row.residentId,
      residentName: row.resident
        ? [row.resident.firstName, row.resident.lastName]
            .filter(Boolean)
            .join(' ')
        : '',
      place: this.placeLabel(row.lease),
      title: row.title,
      category: row.category,
      description: row.description,
      priority: row.priority as TenantPortalMaintenanceDto['priority'],
      status: row.status as TenantPortalMaintenanceDto['status'],
      messageCount: row._count?.messages ?? 0,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private dateRange(from?: string, to?: string) {
    if (!from && !to) return undefined;
    const range: { gte?: Date; lt?: Date } = {};
    if (from) range.gte = new Date(`${from}T00:00:00.000Z`);
    if (to) {
      const end = new Date(`${to}T00:00:00.000Z`);
      end.setUTCDate(end.getUTCDate() + 1);
      range.lt = end;
    }
    return range;
  }

  private pageWindow(page: number, pageSize: number, total: number) {
    const pageCount = Math.max(1, Math.ceil(total / pageSize));
    const safe = Math.min(Math.max(page, 1), pageCount);
    return { page: safe, skip: (safe - 1) * pageSize, take: pageSize };
  }

  private slicePage<T>(rows: T[], page: number, pageSize: number) {
    const window = this.pageWindow(page, pageSize, rows.length);
    return {
      items: rows.slice(window.skip, window.skip + window.take),
      page: window.page,
      pageSize,
      total: rows.length,
    };
  }

  private paymentSearch(search?: string): Prisma.LeasePaymentWhereInput {
    if (!search) return {};
    const or: Prisma.LeasePaymentWhereInput[] = [
      { reference: { contains: search, mode: 'insensitive' } },
      { notes: { contains: search, mode: 'insensitive' } },
    ];
    const value = search.toLowerCase();
    if (value.includes('rent')) or.push({ type: 'rent' });
    if (value.includes('deposit')) or.push({ type: 'deposit' });
    if (value.includes('balance')) or.push({ type: 'balance' });
    if (value === 'fee') or.push({ type: 'fee' });
    if (value.includes('bank')) or.push({ method: 'bank_transfer' });
    if (value === 'cash') or.push({ method: 'cash' });
    if (value === 'card') or.push({ method: 'card' });
    if (value.includes('cheque') || value.includes('check')) {
      or.push({ method: 'cheque' });
    }
    return { OR: or };
  }

  private async readBrandLogo(branding: Prisma.JsonValue) {
    const record =
      branding && typeof branding === 'object' && !Array.isArray(branding)
        ? (branding as Record<string, unknown>)
        : {};
    const logoUrl = typeof record.logoUrl === 'string' ? record.logoUrl : '';
    if (!logoUrl) return null;
    try {
      const bytes = logoUrl.startsWith('s3:')
        ? await this.objectStorage.getObjectBuffer(logoUrl)
        : logoUrl.startsWith('http')
          ? Buffer.from(
              await (
                await fetch(logoUrl, { signal: AbortSignal.timeout(4000) })
              ).arrayBuffer(),
            )
          : null;
      if (!bytes?.length) return null;
      const png = bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a';
      const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8;
      return png || jpeg ? bytes : null;
    } catch {
      return null;
    }
  }

  private receiptNumber(paymentId: string) {
    return `RCP-${paymentId.replace(/-/g, '').slice(-8).toUpperCase()}`;
  }

  private paymentLabel(type: string) {
    if (type === 'deposit') return 'Deposit';
    if (type === 'fee') return 'Fee';
    if (type === 'balance') return 'Balance';
    return 'Rent';
  }

  private paymentTotals(lease: PortalLeaseRow) {
    const payments = (lease.payments ?? []).filter((item) => !item.deletedAt);
    let rentPaid = 0;
    let depositPaid = 0;
    let feesPaid = 0;

    for (const payment of payments) {
      const amount = Number(payment.amount.toString());
      if (payment.type === 'deposit') {
        depositPaid += amount;
      } else if (payment.type === 'fee') {
        feesPaid += amount;
      } else {
        rentPaid += amount;
      }
    }

    const rentAmount = Number(lease.rentAmount.toString());
    const feesDue = (lease.feeLineItems ?? []).reduce(
      (sum, item) => sum + Number(item.amount.toString()),
      0,
    );
    const amountPaidNow = Number(lease.depositAmount?.toString() ?? 0);
    const recordedPaid = rentPaid + depositPaid + feesPaid;
    const amountPaid = Math.max(recordedPaid, amountPaidNow);
    const totalDue = rentAmount + feesDue;
    const balanceDue = Math.max(0, totalDue - amountPaid);

    return {
      rentPaid: rentPaid.toFixed(2),
      amountPaid: amountPaid.toFixed(2),
      balanceDue: balanceDue.toFixed(2),
    };
  }

  private toRenewalDto(row: RenewalRow): LeaseRenewalRequestDto {
    return {
      id: row.id,
      leaseId: row.leaseId,
      residentId: row.residentId,
      residentName: `${row.resident.firstName} ${row.resident.lastName}`.trim(),
      unitNumber: row.lease.unit.unitNumber,
      propertyName: row.lease.unit.building.property.name,
      requestedTermMonths: row.requestedTermMonths,
      message: row.message,
      status: row.status as LeaseRenewalRequestDto['status'],
      reviewNote: row.reviewNote,
      reviewedAt: row.reviewedAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
      currentEndDate: row.lease.endDate?.toISOString().slice(0, 10) ?? null,
    };
  }
}
