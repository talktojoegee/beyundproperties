import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import { PasswordService, TokenService } from '@saas/auth';
import { Prisma, PrismaService } from '@saas/database';
import {
  LeasePaymentDto,
  LeaseRenewalRequestDto,
  ResidentPortalInviteDto,
  TenantPortalAuthDto,
  TenantPortalHomeDto,
  TenantPortalLeaseDto,
  TenantPortalResidentDto,
  TenantPortalWorkspaceDto,
} from '@saas/types';
import {
  EnableResidentPortalInput,
  TenantPortalChangePasswordInput,
  TenantPortalLoginInput,
  TenantPortalRenewalRequestInput,
  TenantPortalUpdateProfileInput,
} from '@saas/validation';

const GENERIC_LOGIN_ERROR = 'Invalid company, email, or password';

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
    building: {
      name: string;
      property: {
        name: string;
        addressLine1: string | null;
        city: string | null;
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
  ) {}

  async login(input: TenantPortalLoginInput): Promise<TenantPortalAuthDto> {
    const workspace = await this.prisma.tenant.findFirst({
      where: {
        slug: input.workspaceSlug,
        deletedAt: null,
        status: { in: ['active', 'trial'] },
      },
    });
    if (!workspace) {
      throw new UnauthorizedException(GENERIC_LOGIN_ERROR);
    }

    const resident = await this.prisma.resident.findFirst({
      where: {
        tenantId: workspace.id,
        deletedAt: null,
        email: { equals: input.email, mode: 'insensitive' },
      },
      include: { portalAccess: true },
    });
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
    if (!valid) {
      throw new UnauthorizedException(GENERIC_LOGIN_ERROR);
    }

    await this.prisma.residentPortalAccess.update({
      where: { id: resident.portalAccess.id },
      data: { lastLoginAt: new Date() },
    });

    const expiresIn = this.tokens.getPortalExpiresInSeconds();
    const accessToken = this.tokens.createPortalAccessToken({
      sub: resident.id,
      email: resident.email ?? input.email,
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
    return rows.map((row) => ({
      id: row.id,
      leaseId: row.leaseId,
      type: row.type as LeasePaymentDto['type'],
      amount: row.amount.toString(),
      method: row.method as LeasePaymentDto['method'],
      reference: row.reference,
      notes: row.notes,
      paidAt: row.paidAt.toISOString(),
      postedToGl: row.postedToGl,
    }));
  }

  async updateProfile(
    tenantId: string,
    residentId: string,
    input: TenantPortalUpdateProfileInput,
  ) {
    await this.prisma.resident.update({
      where: { id: residentId },
      data: {
        ...(input.phone !== undefined ? { phone: input.phone || null } : {}),
        ...(input.alternatePhone !== undefined
          ? { alternatePhone: input.alternatePhone || null }
          : {}),
      },
    });
    const resident = await this.requireResident(tenantId, residentId);
    return this.toResidentDto(resident);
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

  async getPortalStatus(
    tenantId: string,
    residentId: string,
  ): Promise<ResidentPortalInviteDto> {
    await this.requireResident(tenantId, residentId);
    const workspace = await this.requireWorkspace(tenantId);
    const access = await this.prisma.residentPortalAccess.findFirst({
      where: { tenantId, residentId },
    });
    return {
      portalEnabled: Boolean(access?.enabled),
      lastLoginAt: access?.lastLoginAt?.toISOString() ?? null,
      loginPath: `/portal/login?company=${encodeURIComponent(workspace.slug)}`,
    };
  }

  async enablePortal(
    tenantId: string,
    residentId: string,
    input: EnableResidentPortalInput,
  ): Promise<ResidentPortalInviteDto> {
    const resident = await this.requireResident(tenantId, residentId);
    if (!resident.email) {
      throw new BadRequestException(
        'Add an email address to this tenant before enabling portal access',
      );
    }

    const workspace = await this.requireWorkspace(tenantId);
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
      lastLoginAt: access.lastLoginAt?.toISOString() ?? null,
      temporaryPassword,
      loginPath: `/portal/login?company=${encodeURIComponent(workspace.slug)}`,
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
            include: { property: true },
          },
        },
      },
      payments: {
        where: { deletedAt: null },
        select: { type: true, amount: true, deletedAt: true },
      },
      feeLineItems: true,
    } as const;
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
    firstName: string;
    lastName: string;
    email: string | null;
    phone: string | null;
    alternatePhone: string | null;
  }): TenantPortalResidentDto {
    return {
      id: resident.id,
      firstName: resident.firstName,
      lastName: resident.lastName,
      email: resident.email,
      phone: resident.phone,
      alternatePhone: resident.alternatePhone,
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
    const address = [property.addressLine1, property.city]
      .filter(Boolean)
      .join(', ');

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
      bedrooms: lease.unit.bedrooms,
      buildingName: lease.unit.building.name,
      propertyName: property.name,
      propertyAddress: address || null,
    };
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
