import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, PrismaService } from '@saas/database';
import type {
  CreateLogisticsRiderInput,
  ListLogisticsRidersInput,
  UpdateLogisticsRiderInput,
} from '@saas/validation';

@Injectable()
export class LogisticsRiderService {
  constructor(private readonly prisma: PrismaService) {}

  async list(tenantId: string, query: ListLogisticsRidersInput) {
    const where: Prisma.LogisticsRiderWhereInput = {
      tenantId,
      deletedAt: null,
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            OR: [
              { firstName: { contains: query.search, mode: 'insensitive' } },
              { lastName: { contains: query.search, mode: 'insensitive' } },
              { phone: { contains: query.search, mode: 'insensitive' } },
              { riderCode: { contains: query.search, mode: 'insensitive' } },
              { email: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const skip = (query.page - 1) * query.limit;
    const [total, rows] = await Promise.all([
      this.prisma.logisticsRider.count({ where }),
      this.prisma.logisticsRider.findMany({
        where,
        orderBy: [{ firstName: 'asc' }, { lastName: 'asc' }],
        skip,
        take: query.limit,
      }),
    ]);

    return {
      data: rows.map((row) => this.toDto(row)),
      meta: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  }

  async listActive(tenantId: string) {
    const rows = await this.prisma.logisticsRider.findMany({
      where: {
        tenantId,
        deletedAt: null,
        status: { in: ['active', 'available', 'busy'] },
      },
      orderBy: [{ firstName: 'asc' }, { lastName: 'asc' }],
      take: 200,
    });
    return rows.map((row) => this.toSummary(row));
  }

  async get(tenantId: string, id: string) {
    const row = await this.requireRider(tenantId, id);
    return this.toDto(row);
  }

  async create(tenantId: string, input: CreateLogisticsRiderInput) {
    const created = await this.prisma.logisticsRider.create({
      data: {
        tenantId,
        riderCode: input.riderCode,
        firstName: input.firstName,
        lastName: input.lastName,
        phone: input.phone,
        email: input.email,
        address: input.address,
        status: input.status,
        vehicleType: input.vehicleType,
        vehicleRegistration: input.vehicleRegistration,
        vehicleModel: input.vehicleModel,
        licenseNumber: input.licenseNumber,
        licenseExpiry: input.licenseExpiry
          ? new Date(input.licenseExpiry)
          : null,
        idType: input.idType,
        idNumber: input.idNumber,
        emergencyContactName: input.emergencyContactName,
        emergencyContactPhone: input.emergencyContactPhone,
        bankName: input.bankName,
        bankAccountName: input.bankAccountName,
        bankAccountNumber: input.bankAccountNumber,
        notes: input.notes,
        hubId: input.hubId,
      },
    });
    return this.toDto(created);
  }

  async update(tenantId: string, id: string, input: UpdateLogisticsRiderInput) {
    await this.requireRider(tenantId, id);
    const updated = await this.prisma.logisticsRider.update({
      where: { id },
      data: {
        riderCode: input.riderCode,
        firstName: input.firstName,
        lastName: input.lastName,
        phone: input.phone,
        email: input.email,
        address: input.address,
        status: input.status,
        vehicleType: input.vehicleType,
        vehicleRegistration: input.vehicleRegistration,
        vehicleModel: input.vehicleModel,
        licenseNumber: input.licenseNumber,
        licenseExpiry:
          input.licenseExpiry === undefined
            ? undefined
            : input.licenseExpiry
              ? new Date(input.licenseExpiry)
              : null,
        idType: input.idType,
        idNumber: input.idNumber,
        emergencyContactName: input.emergencyContactName,
        emergencyContactPhone: input.emergencyContactPhone,
        bankName: input.bankName,
        bankAccountName: input.bankAccountName,
        bankAccountNumber: input.bankAccountNumber,
        notes: input.notes,
        hubId: input.hubId,
      },
    });
    return this.toDto(updated);
  }

  async softDelete(tenantId: string, id: string) {
    await this.requireRider(tenantId, id);
    await this.prisma.logisticsRider.update({
      where: { id },
      data: { deletedAt: new Date(), status: 'inactive' },
    });
    return { message: 'Rider removed' };
  }

  async requireRider(tenantId: string, id: string) {
    const row = await this.prisma.logisticsRider.findFirst({
      where: { id, tenantId, deletedAt: null },
    });
    if (!row) {
      throw new NotFoundException('Rider not found');
    }
    return row;
  }

  toSummary(row: {
    id: string;
    firstName: string;
    lastName: string;
    phone: string;
    status: string;
    vehicleType: string;
  }) {
    return {
      id: row.id,
      firstName: row.firstName,
      lastName: row.lastName,
      fullName: `${row.firstName} ${row.lastName}`.trim(),
      phone: row.phone,
      status: row.status,
      vehicleType: row.vehicleType,
    };
  }

  toDto(row: {
    id: string;
    riderCode: string | null;
    firstName: string;
    lastName: string;
    phone: string;
    email: string | null;
    address: string | null;
    status: string;
    vehicleType: string;
    vehicleRegistration: string | null;
    vehicleModel: string | null;
    licenseNumber: string | null;
    licenseExpiry: Date | null;
    idType: string | null;
    idNumber: string | null;
    emergencyContactName: string | null;
    emergencyContactPhone: string | null;
    bankName: string | null;
    bankAccountName: string | null;
    bankAccountNumber: string | null;
    notes: string | null;
    hubId: string | null;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      ...this.toSummary(row),
      riderCode: row.riderCode,
      email: row.email,
      address: row.address,
      hubId: row.hubId,
      vehicleRegistration: row.vehicleRegistration,
      vehicleModel: row.vehicleModel,
      licenseNumber: row.licenseNumber,
      licenseExpiry: row.licenseExpiry
        ? row.licenseExpiry.toISOString().slice(0, 10)
        : null,
      idType: row.idType,
      idNumber: row.idNumber,
      emergencyContactName: row.emergencyContactName,
      emergencyContactPhone: row.emergencyContactPhone,
      bankName: row.bankName,
      bankAccountName: row.bankAccountName,
      bankAccountNumber: row.bankAccountNumber,
      notes: row.notes,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }
}
