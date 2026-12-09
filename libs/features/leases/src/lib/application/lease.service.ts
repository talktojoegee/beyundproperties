import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { mkdir, unlink, writeFile } from 'fs/promises';
import * as path from 'path';
import { ObjectStorageService, Prisma, PrismaService } from '@saas/database';
import { TenantPortalDocumentDto } from '@saas/types';
import {
  LeaseFeeLineItemSummary,
  LeasePaymentSummary,
  LeaseSummary,
  PaginatedResult,
  ResidentSummary,
} from '@saas/domain-property';
import {
  CreateLeaseFeeLineItemInput,
  CreateLeaseInput,
  CreateLeasePaymentInput,
  CreateResidentInput,
  UpdateLeaseInput,
  UpdateResidentInput,
} from '@saas/validation';
import { allocatePortalCode } from './portal-code';
import { TenancyFeeTypeService } from './tenancy-fee-type.service';

const RESIDENT_PHOTO_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const RESIDENT_DOCUMENT_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const MAX_RESIDENT_DOCUMENT_BYTES = 10 * 1024 * 1024;
const MAX_RESIDENT_PHOTO_BYTES = 5 * 1024 * 1024;

export interface UploadedResidentPhotoFile {
  buffer: Buffer;
  mimetype: string;
  size: number;
  originalname: string;
}

type LeaseWithRelations = {
  id: string;
  unitId: string;
  residentId: string;
  startDate: Date;
  endDate: Date | null;
  rentAmount: Prisma.Decimal;
  depositAmount: Prisma.Decimal | null;
  status: string;
  signedAt: Date | null;
  unit: {
    unitNumber: string;
    buildingId?: string;
    building?: {
      id: string;
      name: string;
      property?: {
        id: string;
        slug: string;
        name: string;
      } | null;
    } | null;
  };
  resident: { firstName: string; lastName: string };
  payments?: Array<{
    type: string;
    amount: Prisma.Decimal;
    deletedAt: Date | null;
    feeLineItemId?: string | null;
  }>;
  feeLineItems?: Array<{
    id: string;
    feeTypeOptionId: string | null;
    feeTypeSlug: string;
    label: string;
    amount: Prisma.Decimal;
    sortOrder: number;
  }>;
};

@Injectable()
export class LeaseService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly feeTypes: TenancyFeeTypeService,
    private readonly objectStorage: ObjectStorageService,
  ) {}

  private leaseInclude() {
    return {
      unit: {
        include: {
          building: {
            include: {
              property: {
                select: { id: true, slug: true, name: true },
              },
            },
          },
        },
      },
      resident: true,
      payments: {
        where: { deletedAt: null },
        select: {
          type: true,
          amount: true,
          deletedAt: true,
          feeLineItemId: true,
        },
      },
      feeLineItems: {
        orderBy: [{ sortOrder: 'asc' as const }, { createdAt: 'asc' as const }],
      },
    };
  }

  async listResidents(
    tenantId: string,
    query: { page: number; limit: number; search?: string },
  ): Promise<PaginatedResult<ResidentSummary>> {
    const where: Prisma.ResidentWhereInput = {
      tenantId,
      deletedAt: null,
      ...(query.search
        ? {
            OR: [
              { firstName: { contains: query.search, mode: 'insensitive' } },
              { middleName: { contains: query.search, mode: 'insensitive' } },
              { lastName: { contains: query.search, mode: 'insensitive' } },
              { email: { contains: query.search, mode: 'insensitive' } },
              { phone: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.resident.count({ where }),
      this.prisma.resident.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { lastName: 'asc' },
        include: {
          portalAccess: { select: { enabled: true, lastLoginAt: true } },
          _count: {
            select: {
              leases: { where: { status: 'active', deletedAt: null } },
            },
          },
        },
      }),
    ]);

    return {
      data: rows.map((resident) => this.toResidentSummary(resident)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async getResident(tenantId: string, id: string): Promise<ResidentSummary> {
    const resident = await this.prisma.resident.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: {
        portalAccess: { select: { enabled: true, lastLoginAt: true } },
        _count: {
          select: {
            leases: { where: { status: 'active', deletedAt: null } },
          },
        },
      },
    });

    if (!resident) {
      throw new NotFoundException('Resident not found');
    }

    return this.toResidentSummary(resident);
  }

  async createResident(tenantId: string, input: CreateResidentInput) {
    const portalCode = await allocatePortalCode(async (code) => {
      const existing = await this.prisma.resident.findFirst({
        where: { portalCode: code },
        select: { id: true },
      });
      return Boolean(existing);
    });
    const resident = await this.prisma.resident.create({
      data: {
        tenantId,
        portalCode,
        firstName: input.firstName,
        middleName: input.middleName,
        lastName: input.lastName,
        email: input.email,
        phone: input.phone,
        alternatePhone: input.alternatePhone,
        profile: this.withoutPhotoUrl(input.profile) as Prisma.InputJsonValue,
      },
    });

    return this.getResident(tenantId, resident.id);
  }

  async updateResident(
    tenantId: string,
    id: string,
    input: UpdateResidentInput,
  ) {
    const existing = await this.requireResident(tenantId, id);
    const existingProfile = this.parseResidentProfile(existing.profile);

    await this.prisma.resident.update({
      where: { id },
      data: {
        ...(input.firstName !== undefined
          ? { firstName: input.firstName }
          : {}),
        ...(input.middleName !== undefined
          ? { middleName: input.middleName ?? null }
          : {}),
        ...(input.lastName !== undefined ? { lastName: input.lastName } : {}),
        ...(input.email !== undefined ? { email: input.email ?? null } : {}),
        ...(input.phone !== undefined ? { phone: input.phone ?? null } : {}),
        ...(input.alternatePhone !== undefined
          ? { alternatePhone: input.alternatePhone ?? null }
          : {}),
        ...(input.profile !== undefined
          ? {
              profile: {
                ...existingProfile,
                ...this.withoutPhotoUrl(input.profile),
                photoUrl: existingProfile.photoUrl ?? null,
              } as Prisma.InputJsonValue,
            }
          : {}),
      },
    });

    return this.getResident(tenantId, id);
  }

  async uploadResidentPhoto(
    tenantId: string,
    id: string,
    file: UploadedResidentPhotoFile,
  ) {
    const resident = await this.requireResident(tenantId, id);
    const mimeType = this.resolvePhotoMime(file);

    if (!file?.buffer?.length) {
      throw new BadRequestException('No photo provided');
    }
    if (!RESIDENT_PHOTO_MIME_TYPES.has(mimeType)) {
      throw new BadRequestException(
        'Photo must be a JPEG, PNG, WebP, or GIF image',
      );
    }
    if (file.size > MAX_RESIDENT_PHOTO_BYTES) {
      throw new BadRequestException('Photo must be 5MB or smaller');
    }

    const existingProfile = this.parseResidentProfile(resident.profile);
    if (existingProfile.photoUrl) {
      await this.objectStorage.deleteObject(existingProfile.photoUrl);
    }

    const stored = await this.objectStorage.putTenantObject(
      tenantId,
      'residents',
      {
        buffer: file.buffer,
        contentType: mimeType,
        originalName: file.originalname,
      },
      {
        extraSegments: [id],
        fallbackExt: '.jpg',
      },
    );

    await this.prisma.resident.update({
      where: { id },
      data: {
        profile: {
          ...existingProfile,
          photoUrl: stored.filePath,
        } as Prisma.InputJsonValue,
      },
    });

    return this.getResident(tenantId, id);
  }

  async removeResidentPhoto(tenantId: string, id: string) {
    const resident = await this.requireResident(tenantId, id);
    const existingProfile = this.parseResidentProfile(resident.profile);

    if (existingProfile.photoUrl) {
      await this.objectStorage.deleteObject(existingProfile.photoUrl);
    }

    await this.prisma.resident.update({
      where: { id },
      data: {
        profile: {
          ...existingProfile,
          photoUrl: null,
        } as Prisma.InputJsonValue,
      },
    });

    return this.getResident(tenantId, id);
  }

  async listLeases(
    tenantId: string,
    query: {
      page: number;
      limit: number;
      search?: string;
      status?: string;
      statuses?: string;
      unitId?: string;
      residentId?: string;
      renewalWithinDays?: number;
    },
  ): Promise<PaginatedResult<LeaseSummary>> {
    const statusList = query.statuses
      ? query.statuses
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean)
      : query.status
        ? [query.status]
        : undefined;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const renewalEnd =
      query.renewalWithinDays != null
        ? new Date(
            today.getTime() + query.renewalWithinDays * 24 * 60 * 60 * 1000,
          )
        : null;

    const where: Prisma.LeaseWhereInput = {
      tenantId,
      deletedAt: null,
      ...(statusList?.length ? { status: { in: statusList as never[] } } : {}),
      ...(query.unitId ? { unitId: query.unitId } : {}),
      ...(query.residentId ? { residentId: query.residentId } : {}),
      ...(renewalEnd
        ? {
            status: 'active',
            endDate: {
              gte: today,
              lte: renewalEnd,
            },
          }
        : {}),
      ...(query.search
        ? {
            OR: [
              {
                unit: {
                  unitNumber: { contains: query.search, mode: 'insensitive' },
                },
              },
              {
                resident: {
                  OR: [
                    {
                      firstName: {
                        contains: query.search,
                        mode: 'insensitive',
                      },
                    },
                    {
                      lastName: {
                        contains: query.search,
                        mode: 'insensitive',
                      },
                    },
                  ],
                },
              },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.lease.count({ where }),
      this.prisma.lease.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: query.unitId
          ? [{ status: 'asc' as const }, { startDate: 'desc' as const }]
          : { createdAt: 'desc' as const },
        include: this.leaseInclude(),
      }),
    ]);

    await Promise.all(
      rows.map((lease) =>
        this.ensureInitialPaymentRecorded(tenantId, lease.id),
      ),
    );

    const refreshed = await this.prisma.lease.findMany({
      where: { id: { in: rows.map((row) => row.id) } },
      include: this.leaseInclude(),
    });
    const byId = new Map(refreshed.map((row) => [row.id, row]));

    return {
      data: rows.map((lease) =>
        this.toLeaseSummary(byId.get(lease.id) ?? lease),
      ),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async getLease(tenantId: string, id: string): Promise<LeaseSummary> {
    await this.ensureInitialPaymentRecorded(tenantId, id);

    const lease = await this.prisma.lease.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: this.leaseInclude(),
    });

    if (!lease) {
      throw new NotFoundException('Lease not found');
    }

    return this.toLeaseSummary(lease);
  }

  async getOverview(tenantId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const renewalEnd = new Date(today);
    renewalEnd.setDate(renewalEnd.getDate() + 90);
    const trendStart = new Date(today);
    trendStart.setDate(trendStart.getDate() - 13);

    const leaseBase = { tenantId, deletedAt: null as null };

    const [
      tenantCount,
      tenantsWithLeases,
      statusGroups,
      totalUnits,
      monthlyRentAgg,
      renewalsDue,
      recentLeaseRows,
      upcomingRows,
    ] = await Promise.all([
      this.prisma.resident.count({
        where: { tenantId, deletedAt: null },
      }),
      this.prisma.resident.count({
        where: {
          tenantId,
          deletedAt: null,
          leases: { some: { status: 'active', deletedAt: null } },
        },
      }),
      this.prisma.lease.groupBy({
        by: ['status'],
        where: leaseBase,
        _count: { status: true },
      }),
      this.prisma.unit.count({
        where: {
          tenantId,
          deletedAt: null,
          building: { deletedAt: null, property: { deletedAt: null } },
        },
      }),
      this.prisma.lease.aggregate({
        where: { ...leaseBase, status: 'active' },
        _sum: { rentAmount: true },
      }),
      this.prisma.lease.count({
        where: {
          ...leaseBase,
          status: 'active',
          endDate: { gte: today, lte: renewalEnd },
        },
      }),
      this.prisma.lease.findMany({
        where: leaseBase,
        orderBy: { updatedAt: 'desc' },
        take: 80,
        include: this.leaseInclude(),
      }),
      this.prisma.lease.findMany({
        where: {
          ...leaseBase,
          status: 'active',
          endDate: { gte: today, lte: renewalEnd },
        },
        orderBy: { endDate: 'asc' },
        take: 6,
        include: this.leaseInclude(),
      }),
    ]);

    const statusMap = new Map(
      statusGroups.map((row) => [row.status, row._count.status]),
    );
    const occupiedUnits = statusMap.get('active') ?? 0;
    const pendingMoveIns = statusMap.get('draft') ?? 0;
    const vacantEstimate = Math.max(totalUnits - occupiedUnits, 0);
    const monthlyRent = Number(monthlyRentAgg._sum.rentAmount ?? 0);
    const occupancyRate =
      totalUnits > 0 ? Math.round((occupiedUnits / totalUnits) * 100) : null;

    const statuses = ['draft', 'active', 'expired', 'terminated'] as const;
    const statusCounts = statuses.map((status) => ({
      status,
      count: statusMap.get(status) ?? 0,
    }));

    const occupancyBreakdown = [
      { name: 'Occupied', count: occupiedUnits, fill: '#16a34a' },
      { name: 'Pending move-in', count: pendingMoveIns, fill: '#f59e0b' },
      { name: 'Vacant', count: vacantEstimate, fill: '#94a3b8' },
    ];

    const trendBuckets: Array<{ date: string; label: string; count: number }> =
      [];
    for (let offset = 13; offset >= 0; offset -= 1) {
      const date = new Date(today);
      date.setDate(today.getDate() - offset);
      const iso = date.toISOString().slice(0, 10);
      trendBuckets.push({
        date: iso,
        label: date.toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
        }),
        count: 0,
      });
    }
    const trendLookup = new Map(
      trendBuckets.map((bucket) => [bucket.date, bucket]),
    );

    const recentActivities: Array<{
      id: string;
      at: string;
      kind: 'activated' | 'draft' | 'terminated' | 'renewal';
      title: string;
      detail: string;
    }> = [];

    for (const lease of recentLeaseRows) {
      const summary = this.toLeaseSummary(lease as LeaseWithRelations);
      const detail = `${summary.residentName} · Unit ${summary.unitNumber}`;

      if (summary.signedAt) {
        const day = new Date(summary.signedAt).toISOString().slice(0, 10);
        const bucket = trendLookup.get(day);
        if (bucket) bucket.count += 1;
        recentActivities.push({
          id: `${summary.id}-activated`,
          at: summary.signedAt,
          kind: 'activated',
          title: 'Lease activated',
          detail,
        });
      }
      if (summary.status === 'draft') {
        const bucket = trendLookup.get(summary.startDate);
        if (bucket) bucket.count += 1;
        recentActivities.push({
          id: `${summary.id}-draft`,
          at: `${summary.startDate}T12:00:00.000Z`,
          kind: 'draft',
          title: 'Draft lease created',
          detail,
        });
      }
      if (summary.status === 'terminated') {
        const at = summary.endDate
          ? `${summary.endDate}T12:00:00.000Z`
          : `${summary.startDate}T12:00:00.000Z`;
        if (summary.endDate) {
          const bucket = trendLookup.get(summary.endDate);
          if (bucket) bucket.count += 1;
        }
        recentActivities.push({
          id: `${summary.id}-terminated`,
          at,
          kind: 'terminated',
          title: 'Lease terminated',
          detail,
        });
      }
      if (
        summary.status === 'active' &&
        summary.endDate &&
        summary.endDate >= today.toISOString().slice(0, 10) &&
        summary.endDate <= renewalEnd.toISOString().slice(0, 10)
      ) {
        recentActivities.push({
          id: `${summary.id}-renewal`,
          at: `${summary.endDate}T12:00:00.000Z`,
          kind: 'renewal',
          title: 'Renewal due soon',
          detail,
        });
      }
    }

    recentActivities.sort(
      (a, b) => new Date(b.at).getTime() - new Date(a.at).getTime(),
    );

    return {
      tenantCount,
      tenantsWithLeases,
      totalUnits,
      occupiedUnits,
      pendingMoveIns,
      vacantEstimate,
      renewalsDue,
      monthlyRent,
      occupancyRate,
      statusCounts,
      occupancyBreakdown,
      activityTrend: trendBuckets,
      recentActivities: recentActivities.slice(0, 12),
      upcomingRenewals: upcomingRows.map((lease) =>
        this.toLeaseSummary(lease as LeaseWithRelations),
      ),
    };
  }

  async createLease(tenantId: string, input: CreateLeaseInput) {
    await this.requireUnit(tenantId, input.unitId);
    await this.requireResident(tenantId, input.residentId);
    await this.feeTypes.ensureDefaults(tenantId);

    const amountPaidNow = input.amountPaidNow ?? input.depositAmount ?? null;
    const feeLineInputs = input.feeLineItems ?? [];
    const feesTotal = feeLineInputs.reduce((sum, item) => sum + item.amount, 0);
    const maxPayable = input.rentAmount + feesTotal;

    if (amountPaidNow != null && amountPaidNow > maxPayable + 0.0001) {
      throw new BadRequestException(
        'Amount paid now cannot exceed annual rent plus selected fees',
      );
    }

    const activeLease = await this.prisma.lease.findFirst({
      where: {
        unitId: input.unitId,
        tenantId,
        status: 'active',
        deletedAt: null,
      },
    });

    if (activeLease) {
      throw new BadRequestException('Unit already has an active lease');
    }

    const resolvedFees = await this.resolveFeeLineInputs(
      tenantId,
      feeLineInputs,
    );

    const lease = await this.prisma.lease.create({
      data: {
        tenantId,
        unitId: input.unitId,
        residentId: input.residentId,
        startDate: input.startDate,
        endDate: input.endDate,
        rentAmount: input.rentAmount,
        depositAmount: amountPaidNow,
        terms: (input.terms ?? {}) as Prisma.InputJsonValue,
        status: 'draft',
        feeLineItems: resolvedFees.length
          ? {
              create: resolvedFees.map((fee, index) => ({
                tenantId,
                feeTypeOptionId: fee.feeTypeOptionId,
                feeTypeSlug: fee.feeTypeSlug,
                label: fee.label,
                amount: fee.amount,
                sortOrder: index,
              })),
            }
          : undefined,
      },
    });

    return this.getLease(tenantId, lease.id);
  }

  async updateLease(tenantId: string, id: string, input: UpdateLeaseInput) {
    const lease = await this.requireLease(tenantId, id);

    if (lease.status !== 'draft') {
      throw new BadRequestException('Only draft leases can be updated');
    }

    const rentAmount = input.rentAmount ?? Number(lease.rentAmount.toString());
    const amountPaidNow =
      input.amountPaidNow !== undefined
        ? input.amountPaidNow
        : input.depositAmount !== undefined
          ? input.depositAmount
          : lease.depositAmount
            ? Number(lease.depositAmount.toString())
            : null;

    if (input.feeLineItems) {
      const resolvedFees = await this.resolveFeeLineInputs(
        tenantId,
        input.feeLineItems,
      );
      const feesTotal = resolvedFees.reduce(
        (sum, item) => sum + item.amount,
        0,
      );
      if (
        amountPaidNow != null &&
        amountPaidNow > rentAmount + feesTotal + 0.0001
      ) {
        throw new BadRequestException(
          'Amount paid now cannot exceed annual rent plus selected fees',
        );
      }

      await this.prisma.$transaction(async (tx) => {
        await tx.leaseFeeLineItem.deleteMany({
          where: { leaseId: id, tenantId },
        });
        if (resolvedFees.length) {
          await tx.leaseFeeLineItem.createMany({
            data: resolvedFees.map((fee, index) => ({
              tenantId,
              leaseId: id,
              feeTypeOptionId: fee.feeTypeOptionId,
              feeTypeSlug: fee.feeTypeSlug,
              label: fee.label,
              amount: fee.amount,
              sortOrder: index,
            })),
          });
        }
        await tx.lease.update({
          where: { id },
          data: {
            startDate: input.startDate,
            endDate: input.endDate,
            rentAmount: input.rentAmount,
            depositAmount: amountPaidNow,
            terms: input.terms as Prisma.InputJsonValue | undefined,
          },
        });
      });
    } else {
      if (amountPaidNow != null && amountPaidNow > rentAmount + 0.0001) {
        throw new BadRequestException(
          'Amount paid now cannot exceed annual rent when fee lines are unchanged',
        );
      }

      await this.prisma.lease.update({
        where: { id },
        data: {
          startDate: input.startDate,
          endDate: input.endDate,
          rentAmount: input.rentAmount,
          depositAmount: amountPaidNow,
          terms: input.terms as Prisma.InputJsonValue | undefined,
        },
      });
    }

    return this.getLease(tenantId, id);
  }

  async activateLease(tenantId: string, id: string) {
    const lease = await this.requireLease(tenantId, id);

    if (lease.status !== 'draft') {
      throw new BadRequestException('Only draft leases can be activated');
    }

    const activeLease = await this.prisma.lease.findFirst({
      where: {
        unitId: lease.unitId,
        tenantId,
        status: 'active',
        deletedAt: null,
        id: { not: id },
      },
    });

    if (activeLease) {
      throw new BadRequestException('Unit already has an active lease');
    }

    await this.prisma.lease.update({
      where: { id },
      data: {
        status: 'active',
        signedAt: new Date(),
      },
    });

    await this.prisma.unit.update({
      where: { id: lease.unitId },
      data: { status: 'occupied' },
    });

    await this.ensureInitialPaymentRecorded(tenantId, id);

    return this.getLease(tenantId, id);
  }

  async cancelDraftLease(tenantId: string, id: string) {
    const lease = await this.requireLease(tenantId, id);

    if (lease.status !== 'draft') {
      throw new BadRequestException('Only draft leases can be cancelled');
    }

    await this.prisma.lease.update({
      where: { id },
      data: { status: 'cancelled' },
    });

    return this.getLease(tenantId, id);
  }

  async terminateLease(tenantId: string, id: string) {
    const lease = await this.requireLease(tenantId, id);

    if (lease.status !== 'active') {
      throw new BadRequestException('Only active leases can be terminated');
    }

    await this.prisma.lease.update({
      where: { id },
      data: { status: 'terminated' },
    });

    await this.prisma.unit.update({
      where: { id: lease.unitId },
      data: { status: 'vacant' },
    });

    return this.getLease(tenantId, id);
  }

  async listLeasePayments(
    tenantId: string,
    leaseId: string,
  ): Promise<LeasePaymentSummary[]> {
    await this.requireLease(tenantId, leaseId);
    await this.ensureInitialPaymentRecorded(tenantId, leaseId);

    const rows = await this.prisma.leasePayment.findMany({
      where: { tenantId, leaseId, deletedAt: null },
      orderBy: { paidAt: 'desc' },
    });

    return rows.map((row) => this.toPaymentSummary(row));
  }

  async createLeasePayment(
    tenantId: string,
    leaseId: string,
    input: CreateLeasePaymentInput,
  ): Promise<LeasePaymentSummary> {
    const lease = await this.requireLease(tenantId, leaseId);

    if (
      lease.status === 'cancelled' ||
      lease.status === 'draft' ||
      lease.status === 'terminated'
    ) {
      throw new BadRequestException(
        'Payments can only be recorded on active leases',
      );
    }

    await this.ensureInitialPaymentRecorded(tenantId, leaseId);

    const summary = await this.getLease(tenantId, leaseId);
    const amount = input.amount;

    if (input.type === 'fee') {
      const remainingFees = Math.max(
        0,
        Number(summary.feesDue) - Number(summary.feesPaid),
      );
      if (amount > remainingFees + 0.0001) {
        throw new BadRequestException(
          `Fee payment exceeds remaining fees due (₦${remainingFees.toLocaleString()})`,
        );
      }
    }

    if (input.type === 'rent' || input.type === 'balance') {
      const remainingRent = Math.max(
        0,
        Number(summary.rentAmount) - Number(summary.rentPaid),
      );
      if (amount > remainingRent + 0.0001) {
        throw new BadRequestException(
          `Payment exceeds remaining rent balance (₦${remainingRent.toLocaleString()})`,
        );
      }
    }

    if (input.type === 'deposit') {
      const remainingOverall = Number(summary.balanceDue);
      if (amount > remainingOverall + 0.0001) {
        throw new BadRequestException(
          `Payment exceeds remaining balance due (₦${remainingOverall.toLocaleString()})`,
        );
      }
    }

    const payment = await this.prisma.leasePayment.create({
      data: {
        tenantId,
        leaseId,
        type: input.type,
        amount,
        method: input.method,
        reference: input.reference?.trim() || null,
        notes: input.notes?.trim() || null,
        paidAt: input.paidAt ?? new Date(),
        postedToGl: false,
      },
    });

    return this.toPaymentSummary(payment);
  }

  async getLeaseReceipt(tenantId: string, leaseId: string) {
    await this.ensureInitialPaymentRecorded(tenantId, leaseId);

    const lease = await this.prisma.lease.findFirst({
      where: { id: leaseId, tenantId, deletedAt: null },
      include: {
        unit: {
          include: {
            building: {
              include: {
                property: {
                  select: { id: true, slug: true, name: true },
                },
              },
            },
          },
        },
        resident: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
        payments: {
          where: { deletedAt: null },
          orderBy: { paidAt: 'asc' },
        },
        feeLineItems: {
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        },
      },
    });

    if (!lease) {
      throw new NotFoundException('Lease not found');
    }

    const tenant = await this.prisma.tenant.findFirst({
      where: { id: tenantId },
      select: { name: true },
    });

    const summary = this.toLeaseSummary({
      ...lease,
      unit: lease.unit,
      resident: lease.resident,
      payments: lease.payments,
      feeLineItems: lease.feeLineItems,
    });

    const invoiceLines = [
      ...lease.feeLineItems.map((item) => ({
        description: item.label,
        amount: item.amount.toString(),
        category: 'Fee / charge',
      })),
      {
        description: 'Annual rent',
        amount: lease.rentAmount.toString(),
        category: 'Rent',
      },
    ];

    const invoiceTotal = invoiceLines
      .reduce((sum, line) => sum + Number(line.amount), 0)
      .toFixed(2);

    const paymentLines = lease.payments.map((payment) => {
      let description =
        payment.type === 'fee'
          ? 'Fee payment'
          : payment.type === 'deposit'
            ? 'Initial payment'
            : payment.type === 'balance'
              ? 'Balance payment'
              : 'Annual rent';

      if (payment.type === 'fee' && payment.notes) {
        description = payment.notes.split('—')[0]?.trim() || description;
      } else if (payment.feeLineItemId) {
        const fee = lease.feeLineItems.find(
          (item) => item.id === payment.feeLineItemId,
        );
        if (fee) {
          description = fee.label;
        }
      }

      return {
        description,
        amount: payment.amount.toString(),
        method: payment.method,
        paidAt: payment.paidAt,
        reference: payment.reference,
      };
    });

    const { buildLeaseReceiptPdf } = await import(
      './lease-payment-receipt-pdf.builder'
    );

    const issuedAt =
      lease.payments[lease.payments.length - 1]?.paidAt ??
      lease.signedAt ??
      lease.startDate ??
      new Date();

    const buffer = await buildLeaseReceiptPdf({
      tenantName: tenant?.name ?? 'Property management',
      receiptNumber: `LR-${lease.id.slice(0, 8).toUpperCase()}`,
      issuedAt,
      unitNumber: lease.unit.unitNumber,
      residentName:
        `${lease.resident.firstName} ${lease.resident.lastName}`.trim(),
      residentEmail: lease.resident.email,
      residentPhone: lease.resident.phone,
      leaseStart: lease.startDate,
      leaseEnd: lease.endDate,
      leaseStatus: lease.status,
      invoiceLines,
      paymentLines,
      invoiceTotal,
      amountPaid: summary.amountPaid,
      balanceDue: summary.balanceDue,
    });

    return {
      pdf: buffer.toString('base64'),
      filename: `lease-receipt-${lease.unit.unitNumber.replace(/\s+/g, '-').toLowerCase()}-${lease.id.slice(0, 8)}.pdf`,
      contentType: 'application/pdf' as const,
    };
  }

  async getLeasePaymentReceipt(
    tenantId: string,
    leaseId: string,
    _paymentId: string,
  ) {
    // Per-payment downloads now return the consolidated lease receipt.
    return this.getLeaseReceipt(tenantId, leaseId);
  }

  /**
   * Amount paid now on a lease is money collected at signing / move-in.
   * Allocates across fee line items first, then rent. Legacy leases without
   * fee lines continue to record a deposit payment for the full amount.
   */
  private async ensureInitialPaymentRecorded(
    tenantId: string,
    leaseId: string,
  ) {
    const lease = await this.prisma.lease.findFirst({
      where: { id: leaseId, tenantId, deletedAt: null },
      include: {
        payments: {
          where: { deletedAt: null },
          select: {
            type: true,
            amount: true,
            feeLineItemId: true,
            notes: true,
          },
        },
        feeLineItems: {
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        },
      },
    });

    if (!lease) {
      return;
    }

    if (lease.status === 'draft' || lease.status === 'cancelled') {
      return;
    }

    const amountPaidNow = Number(lease.depositAmount?.toString() ?? 0);
    if (amountPaidNow <= 0) {
      return;
    }

    const paidAt = lease.signedAt ?? lease.startDate ?? new Date();
    const feeLines = lease.feeLineItems;
    const alreadyRecorded = lease.payments.reduce(
      (sum, payment) => sum + Number(payment.amount.toString()),
      0,
    );
    let remaining = amountPaidNow - alreadyRecorded;
    if (remaining <= 0.009) {
      return;
    }

    if (!feeLines.length) {
      await this.prisma.leasePayment.create({
        data: {
          tenantId,
          leaseId,
          type: 'deposit',
          amount: remaining,
          method: 'bank_transfer',
          reference: null,
          notes: 'Amount paid now recorded from lease agreement',
          paidAt,
          postedToGl: false,
        },
      });
      return;
    }

    for (const line of feeLines) {
      if (remaining <= 0.009) {
        break;
      }

      const lineDue = Number(line.amount.toString());
      const linePaid = lease.payments
        .filter(
          (payment) =>
            payment.type === 'fee' && payment.feeLineItemId === line.id,
        )
        .reduce((sum, payment) => sum + Number(payment.amount.toString()), 0);
      const lineRemaining = Math.max(0, lineDue - linePaid);
      const pay = Math.min(remaining, lineRemaining);

      if (pay <= 0.009) {
        continue;
      }

      await this.prisma.leasePayment.create({
        data: {
          tenantId,
          leaseId,
          feeLineItemId: line.id,
          type: 'fee',
          amount: pay,
          method: 'bank_transfer',
          reference: null,
          notes: `${line.label} — allocated from amount paid now`,
          paidAt,
          postedToGl: false,
        },
      });
      remaining -= pay;
    }

    if (remaining <= 0.009) {
      return;
    }

    const rentPaid = lease.payments
      .filter(
        (payment) => payment.type === 'rent' || payment.type === 'balance',
      )
      .reduce((sum, payment) => sum + Number(payment.amount.toString()), 0);
    const rentDue = Number(lease.rentAmount.toString());
    const rentRemaining = Math.max(0, rentDue - rentPaid);
    const rentPay = Math.min(remaining, rentRemaining);

    if (rentPay <= 0.009) {
      return;
    }

    await this.prisma.leasePayment.create({
      data: {
        tenantId,
        leaseId,
        type: 'rent',
        amount: rentPay,
        method: 'bank_transfer',
        reference: null,
        notes: 'Rent portion allocated from amount paid now',
        paidAt,
        postedToGl: false,
      },
    });
  }

  private async resolveFeeLineInputs(
    tenantId: string,
    inputs: CreateLeaseFeeLineItemInput[],
  ) {
    const resolved: Array<{
      feeTypeOptionId: string | null;
      feeTypeSlug: string;
      label: string;
      amount: number;
    }> = [];

    for (const input of inputs) {
      const feeType = await this.feeTypes.resolveFeeType(tenantId, input);
      if (!feeType) {
        throw new BadRequestException(
          'Each fee line must reference a fee type or include a label',
        );
      }

      resolved.push({
        feeTypeOptionId: feeType.id,
        feeTypeSlug: feeType.slug,
        label: input.label?.trim() || feeType.label,
        amount: input.amount,
      });
    }

    return resolved;
  }

  private async requireResident(tenantId: string, id: string) {
    const resident = await this.prisma.resident.findFirst({
      where: { id, tenantId, deletedAt: null },
    });
    if (!resident) {
      throw new NotFoundException('Resident not found');
    }
    return resident;
  }

  private async requireUnit(tenantId: string, unitId: string) {
    const unit = await this.prisma.unit.findFirst({
      where: { id: unitId, tenantId, deletedAt: null },
    });
    if (!unit) {
      throw new NotFoundException('Unit not found');
    }
    return unit;
  }

  private async requireLease(tenantId: string, id: string) {
    const lease = await this.prisma.lease.findFirst({
      where: { id, tenantId, deletedAt: null },
    });
    if (!lease) {
      throw new NotFoundException('Lease not found');
    }
    return lease;
  }

  private toResidentSummary(resident: {
    id: string;
    portalCode: string;
    firstName: string;
    middleName: string | null;
    lastName: string;
    email: string | null;
    phone: string | null;
    alternatePhone: string | null;
    profile: unknown;
    portalAccess?: { enabled: boolean; lastLoginAt?: Date | null } | null;
    _count: { leases: number };
  }): ResidentSummary {
    return {
      id: resident.id,
      portalCode: resident.portalCode,
      firstName: resident.firstName,
      middleName: resident.middleName,
      lastName: resident.lastName,
      email: resident.email,
      phone: resident.phone,
      alternatePhone: resident.alternatePhone,
      profile: this.toResidentProfileDto(resident.profile),
      activeLeases: resident._count.leases,
      portalEnabled: Boolean(resident.portalAccess?.enabled),
      portalLastLoginAt:
        resident.portalAccess?.lastLoginAt?.toISOString() ?? null,
    };
  }

  private parseResidentProfile(profile: unknown): ResidentSummary['profile'] {
    if (!profile || typeof profile !== 'object' || Array.isArray(profile)) {
      return {};
    }
    return profile as ResidentSummary['profile'];
  }

  private toResidentProfileDto(profile: unknown): ResidentSummary['profile'] {
    const parsed = this.parseResidentProfile(profile);
    return {
      ...parsed,
      photoUrl: parsed.photoUrl
        ? this.objectStorage.resolveFileUrl(parsed.photoUrl, 'residents')
        : null,
    };
  }

  private withoutPhotoUrl(
    profile?: CreateResidentInput['profile'] | UpdateResidentInput['profile'],
  ) {
    if (!profile) {
      return {};
    }
    const { photoUrl: _ignored, ...rest } = profile as typeof profile & {
      photoUrl?: unknown;
    };
    return rest;
  }

  private resolvePhotoMime(file: UploadedResidentPhotoFile) {
    if (RESIDENT_PHOTO_MIME_TYPES.has(file.mimetype)) {
      return file.mimetype;
    }
    const name = file.originalname.toLowerCase();
    if (name.endsWith('.png')) return 'image/png';
    if (name.endsWith('.webp')) return 'image/webp';
    if (name.endsWith('.gif')) return 'image/gif';
    if (name.endsWith('.jpg') || name.endsWith('.jpeg')) return 'image/jpeg';
    return file.mimetype;
  }

  private paymentTotals(lease: LeaseWithRelations) {
    const payments = (lease.payments ?? []).filter((p) => !p.deletedAt);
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

    // Amount paid now counts as collected cash even before activation creates
    // payment rows (draft leases) or if allocation has not caught up yet.
    const amountPaid = Math.max(recordedPaid, amountPaidNow);
    const totalDue = rentAmount + feesDue;
    const balanceDue = Math.max(0, totalDue - amountPaid);

    return {
      rentPaid: rentPaid.toFixed(2),
      depositPaid: depositPaid.toFixed(2),
      feesDue: feesDue.toFixed(2),
      feesPaid: feesPaid.toFixed(2),
      amountPaid: amountPaid.toFixed(2),
      balanceDue: balanceDue.toFixed(2),
    };
  }

  private toFeeLineSummaries(
    lease: LeaseWithRelations,
  ): LeaseFeeLineItemSummary[] {
    return (lease.feeLineItems ?? []).map((item) => ({
      id: item.id,
      feeTypeOptionId: item.feeTypeOptionId,
      feeTypeSlug: item.feeTypeSlug,
      label: item.label,
      amount: item.amount.toString(),
      sortOrder: item.sortOrder,
    }));
  }

  private toLeaseSummary(lease: LeaseWithRelations): LeaseSummary {
    const totals = this.paymentTotals(lease);
    const amountPaidNow = lease.depositAmount?.toString() ?? null;

    return {
      id: lease.id,
      unitId: lease.unitId,
      residentId: lease.residentId,
      unitNumber: lease.unit.unitNumber,
      propertyId: lease.unit.building?.property?.id ?? '',
      propertySlug: lease.unit.building?.property?.slug ?? '',
      propertyName: lease.unit.building?.property?.name ?? '',
      buildingId: lease.unit.buildingId ?? lease.unit.building?.id ?? '',
      buildingName: lease.unit.building?.name ?? '',
      residentName: `${lease.resident.firstName} ${lease.resident.lastName}`,
      startDate: lease.startDate.toISOString().slice(0, 10),
      endDate: lease.endDate?.toISOString().slice(0, 10) ?? null,
      rentAmount: lease.rentAmount.toString(),
      depositAmount: amountPaidNow,
      amountPaidNow,
      amountPaid: totals.amountPaid,
      depositPaid: totals.depositPaid,
      rentPaid: totals.rentPaid,
      feesDue: totals.feesDue,
      feesPaid: totals.feesPaid,
      balanceDue: totals.balanceDue,
      feeLineItems: this.toFeeLineSummaries(lease),
      status: lease.status as LeaseSummary['status'],
      signedAt: lease.signedAt?.toISOString() ?? null,
    };
  }

  async listResidentDocuments(
    tenantId: string,
    residentId: string,
  ): Promise<TenantPortalDocumentDto[]> {
    await this.requireResident(tenantId, residentId);
    const rows = await this.prisma.residentDocument.findMany({
      where: { tenantId, residentId },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      fileName: row.fileName,
      mimeType: row.mimeType,
      fileSize: row.fileSize,
      createdAt: row.createdAt.toISOString(),
    }));
  }

  async uploadResidentDocument(
    tenantId: string,
    residentId: string,
    file: UploadedResidentPhotoFile,
    title?: string,
  ): Promise<TenantPortalDocumentDto> {
    await this.requireResident(tenantId, residentId);
    const mimeType = (file?.mimetype || '').toLowerCase();
    if (!file?.buffer?.length) {
      throw new BadRequestException('No document provided');
    }
    if (!RESIDENT_DOCUMENT_MIME_TYPES.has(mimeType)) {
      throw new BadRequestException('Document must be a PDF or an image');
    }
    if (file.size > MAX_RESIDENT_DOCUMENT_BYTES) {
      throw new BadRequestException('Document must be 10MB or smaller');
    }

    const originalName = path.basename(file.originalname || 'document');
    const extension = path.extname(originalName).slice(0, 8) || '.pdf';
    const fileName = originalName.slice(0, 255);
    const documentTitle =
      title?.trim().slice(0, 160) ||
      path.basename(fileName, path.extname(fileName)).slice(0, 160) ||
      'Document';

    let filePath: string;
    try {
      const stored = await this.objectStorage.putTenantObject(
        tenantId,
        'resident-documents',
        {
          buffer: file.buffer,
          contentType: mimeType,
          originalName: fileName,
        },
        { extraSegments: [residentId], fallbackExt: extension },
      );
      filePath = stored.filePath;
    } catch {
      const relative = path
        .join('resident-documents', `${randomUUID()}${extension}`)
        .replace(/\\/g, '/');
      const absolute = path.resolve(process.cwd(), 'uploads', relative);
      await mkdir(path.dirname(absolute), { recursive: true });
      await writeFile(absolute, file.buffer);
      filePath = relative;
    }

    const row = await this.prisma.residentDocument.create({
      data: {
        tenantId,
        residentId,
        title: documentTitle,
        fileName,
        filePath,
        mimeType,
        fileSize: file.size,
      },
    });
    return {
      id: row.id,
      title: row.title,
      fileName: row.fileName,
      mimeType: row.mimeType,
      fileSize: row.fileSize,
      createdAt: row.createdAt.toISOString(),
    };
  }

  async deleteResidentDocument(
    tenantId: string,
    residentId: string,
    documentId: string,
  ) {
    const row = await this.prisma.residentDocument.findFirst({
      where: { id: documentId, tenantId, residentId },
    });
    if (!row) {
      throw new NotFoundException('Document not found');
    }
    if (row.filePath.startsWith('s3:')) {
      await this.objectStorage.deleteObject(row.filePath);
    } else {
      const root = path.resolve(process.cwd(), 'uploads');
      const resolved = path.resolve(root, row.filePath);
      if (resolved.startsWith(`${root}${path.sep}`)) {
        await unlink(resolved).catch(() => undefined);
      }
    }
    await this.prisma.residentDocument.delete({ where: { id: row.id } });
    return { success: true };
  }

  private toPaymentSummary(row: {
    id: string;
    leaseId: string;
    type: string;
    amount: Prisma.Decimal;
    method: string;
    reference: string | null;
    notes: string | null;
    paidAt: Date;
    postedToGl: boolean;
  }): LeasePaymentSummary {
    return {
      id: row.id,
      leaseId: row.leaseId,
      type: row.type as LeasePaymentSummary['type'],
      amount: row.amount.toString(),
      method: row.method as LeasePaymentSummary['method'],
      reference: row.reference,
      notes: row.notes,
      paidAt: row.paidAt.toISOString(),
      postedToGl: row.postedToGl,
    };
  }
}
