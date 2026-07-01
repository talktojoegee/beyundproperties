import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, PrismaService } from '@saas/database';
import {
  LeaseSummary,
  PaginatedResult,
  ResidentSummary,
} from '@saas/domain-property';
import {
  CreateLeaseInput,
  CreateResidentInput,
  UpdateLeaseInput,
  UpdateResidentInput,
} from '@saas/validation';

@Injectable()
export class LeaseService {
  constructor(private readonly prisma: PrismaService) {}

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
              { lastName: { contains: query.search, mode: 'insensitive' } },
              { email: { contains: query.search, mode: 'insensitive' } },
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
          _count: {
            select: {
              leases: { where: { status: 'active', deletedAt: null } },
            },
          },
        },
      }),
    ]);

    return {
      data: rows.map((resident) => ({
        id: resident.id,
        firstName: resident.firstName,
        lastName: resident.lastName,
        email: resident.email,
        phone: resident.phone,
        activeLeases: resident._count.leases,
      })),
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

    return {
      id: resident.id,
      firstName: resident.firstName,
      lastName: resident.lastName,
      email: resident.email,
      phone: resident.phone,
      activeLeases: resident._count.leases,
    };
  }

  async createResident(tenantId: string, input: CreateResidentInput) {
    const resident = await this.prisma.resident.create({
      data: {
        tenantId,
        firstName: input.firstName,
        lastName: input.lastName,
        email: input.email,
        phone: input.phone,
      },
    });

    return this.getResident(tenantId, resident.id);
  }

  async updateResident(
    tenantId: string,
    id: string,
    input: UpdateResidentInput,
  ) {
    await this.requireResident(tenantId, id);

    await this.prisma.resident.update({
      where: { id },
      data: {
        firstName: input.firstName,
        lastName: input.lastName,
        email: input.email,
        phone: input.phone,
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
      unitId?: string;
      residentId?: string;
    },
  ): Promise<PaginatedResult<LeaseSummary>> {
    const where: Prisma.LeaseWhereInput = {
      tenantId,
      deletedAt: null,
      ...(query.status ? { status: query.status as never } : {}),
      ...(query.unitId ? { unitId: query.unitId } : {}),
      ...(query.residentId ? { residentId: query.residentId } : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.lease.count({ where }),
      this.prisma.lease.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
        include: {
          unit: true,
          resident: true,
        },
      }),
    ]);

    return {
      data: rows.map((lease) => this.toLeaseSummary(lease)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async getLease(tenantId: string, id: string): Promise<LeaseSummary> {
    const lease = await this.prisma.lease.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: { unit: true, resident: true },
    });

    if (!lease) {
      throw new NotFoundException('Lease not found');
    }

    return this.toLeaseSummary(lease);
  }

  async createLease(tenantId: string, input: CreateLeaseInput) {
    await this.requireUnit(tenantId, input.unitId);
    await this.requireResident(tenantId, input.residentId);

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

    const lease = await this.prisma.lease.create({
      data: {
        tenantId,
        unitId: input.unitId,
        residentId: input.residentId,
        startDate: input.startDate,
        endDate: input.endDate,
        rentAmount: input.rentAmount,
        depositAmount: input.depositAmount,
        terms: (input.terms ?? {}) as Prisma.InputJsonValue,
        status: 'draft',
      },
      include: { unit: true, resident: true },
    });

    return this.toLeaseSummary(lease);
  }

  async updateLease(tenantId: string, id: string, input: UpdateLeaseInput) {
    const lease = await this.requireLease(tenantId, id);

    if (lease.status !== 'draft') {
      throw new BadRequestException('Only draft leases can be updated');
    }

    const updated = await this.prisma.lease.update({
      where: { id },
      data: {
        startDate: input.startDate,
        endDate: input.endDate,
        rentAmount: input.rentAmount,
        depositAmount: input.depositAmount,
        terms: input.terms as Prisma.InputJsonValue | undefined,
      },
      include: { unit: true, resident: true },
    });

    return this.toLeaseSummary(updated);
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

    const updated = await this.prisma.lease.update({
      where: { id },
      data: {
        status: 'active',
        signedAt: new Date(),
      },
      include: { unit: true, resident: true },
    });

    await this.prisma.unit.update({
      where: { id: lease.unitId },
      data: { status: 'occupied' },
    });

    return this.toLeaseSummary(updated);
  }

  async terminateLease(tenantId: string, id: string) {
    const lease = await this.requireLease(tenantId, id);

    if (lease.status !== 'active') {
      throw new BadRequestException('Only active leases can be terminated');
    }

    const updated = await this.prisma.lease.update({
      where: { id },
      data: { status: 'terminated' },
      include: { unit: true, resident: true },
    });

    await this.prisma.unit.update({
      where: { id: lease.unitId },
      data: { status: 'vacant' },
    });

    return this.toLeaseSummary(updated);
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

  private toLeaseSummary(lease: {
    id: string;
    unitId: string;
    residentId: string;
    startDate: Date;
    endDate: Date | null;
    rentAmount: Prisma.Decimal;
    depositAmount: Prisma.Decimal | null;
    status: string;
    signedAt: Date | null;
    unit: { unitNumber: string };
    resident: { firstName: string; lastName: string };
  }): LeaseSummary {
    return {
      id: lease.id,
      unitId: lease.unitId,
      residentId: lease.residentId,
      unitNumber: lease.unit.unitNumber,
      residentName: `${lease.resident.firstName} ${lease.resident.lastName}`,
      startDate: lease.startDate.toISOString().slice(0, 10),
      endDate: lease.endDate?.toISOString().slice(0, 10) ?? null,
      rentAmount: lease.rentAmount.toString(),
      depositAmount: lease.depositAmount?.toString() ?? null,
      status: lease.status as LeaseSummary['status'],
      signedAt: lease.signedAt?.toISOString() ?? null,
    };
  }
}
