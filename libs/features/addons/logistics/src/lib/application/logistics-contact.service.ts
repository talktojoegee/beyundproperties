import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, PrismaService } from '@saas/database';
import type {
  CreateLogisticsContactInput,
  ListLogisticsContactsInput,
  UpdateLogisticsContactInput,
} from '@saas/validation';

function phoneTail(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return digits.slice(-10);
}

function phoneMatches(stored: string, contactPhone: string): boolean {
  const a = phoneTail(stored);
  const b = phoneTail(contactPhone);
  return Boolean(a && b && a === b);
}

@Injectable()
export class LogisticsContactService {
  constructor(private readonly prisma: PrismaService) {}

  async list(tenantId: string, query: ListLogisticsContactsInput) {
    const and: Prisma.LogisticsContactWhereInput[] = [
      { tenantId },
      { deletedAt: null },
    ];
    if (query.role) {
      and.push({
        OR: [{ role: query.role }, { role: 'both' }],
      });
    }
    if (query.search) {
      and.push({
        OR: [
          { name: { contains: query.search, mode: 'insensitive' } },
          { phone: { contains: query.search, mode: 'insensitive' } },
          { email: { contains: query.search, mode: 'insensitive' } },
          { city: { contains: query.search, mode: 'insensitive' } },
        ],
      });
    }
    const where: Prisma.LogisticsContactWhereInput = { AND: and };
    const skip = (query.page - 1) * query.limit;
    const [total, rows] = await Promise.all([
      this.prisma.logisticsContact.count({ where }),
      this.prisma.logisticsContact.findMany({
        where,
        orderBy: [{ lastUsedAt: 'desc' }, { name: 'asc' }],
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

  async getById(tenantId: string, id: string) {
    const row = await this.require(tenantId, id);
    return this.toDto(row);
  }

  async getProfile(
    tenantId: string,
    id: string,
    query: {
      page?: number;
      limit?: number;
      partyRole?: 'sender' | 'recipient' | 'all';
    } = {},
  ) {
    const contact = await this.require(tenantId, id);
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(100, Math.max(1, query.limit ?? 25));
    const partyRole = query.partyRole ?? 'all';
    const tail = phoneTail(contact.phone);

    if (!tail) {
      return {
        contact: this.toDto(contact),
        summary: this.emptySummary(),
        shipments: {
          data: [],
          meta: { total: 0, page, limit, totalPages: 1 },
        },
      };
    }

    const asSenderWhere: Prisma.LogisticsShipmentWhereInput = {
      tenantId,
      senderPhone: { endsWith: tail },
    };
    const asRecipientWhere: Prisma.LogisticsShipmentWhereInput = {
      tenantId,
      recipientPhone: { endsWith: tail },
    };
    const anyWhere: Prisma.LogisticsShipmentWhereInput = {
      tenantId,
      OR: [
        { senderPhone: { endsWith: tail } },
        { recipientPhone: { endsWith: tail } },
      ],
    };

    const listWhere: Prisma.LogisticsShipmentWhereInput =
      partyRole === 'sender'
        ? asSenderWhere
        : partyRole === 'recipient'
          ? asRecipientWhere
          : anyWhere;

    const [
      asSender,
      asRecipient,
      totalShipments,
      delivered,
      failedOrReturned,
      inTransit,
      feeAgg,
      insuranceAgg,
      codAgg,
      declaredAgg,
      first,
      last,
      totalFiltered,
      rows,
    ] = await Promise.all([
      this.prisma.logisticsShipment.count({ where: asSenderWhere }),
      this.prisma.logisticsShipment.count({ where: asRecipientWhere }),
      this.prisma.logisticsShipment.count({ where: anyWhere }),
      this.prisma.logisticsShipment.count({
        where: { ...anyWhere, status: 'delivered' },
      }),
      this.prisma.logisticsShipment.count({
        where: {
          ...anyWhere,
          status: {
            in: [
              'delivery_failed',
              'delivery_attempted',
              'returned',
              'cancelled',
            ],
          },
        },
      }),
      this.prisma.logisticsShipment.count({
        where: {
          ...anyWhere,
          status: {
            notIn: [
              'delivered',
              'returned',
              'cancelled',
              'draft',
              'delivery_failed',
            ],
          },
        },
      }),
      this.prisma.logisticsShipment.aggregate({
        where: anyWhere,
        _sum: { deliveryFee: true },
      }),
      this.prisma.logisticsShipment.aggregate({
        where: anyWhere,
        _sum: { insuranceFee: true },
      }),
      this.prisma.logisticsShipment.aggregate({
        where: anyWhere,
        _sum: { codAmount: true },
      }),
      this.prisma.logisticsShipment.aggregate({
        where: anyWhere,
        _sum: { declaredValue: true },
      }),
      this.prisma.logisticsShipment.findFirst({
        where: anyWhere,
        orderBy: { createdAt: 'asc' },
        select: { createdAt: true },
      }),
      this.prisma.logisticsShipment.findFirst({
        where: anyWhere,
        orderBy: { createdAt: 'desc' },
        select: { createdAt: true },
      }),
      this.prisma.logisticsShipment.count({ where: listWhere }),
      this.prisma.logisticsShipment.findMany({
        where: listWhere,
        select: {
          id: true,
          trackingNumber: true,
          status: true,
          deliveryFee: true,
          insuranceFee: true,
          codAmount: true,
          declaredValue: true,
          senderName: true,
          senderPhone: true,
          recipientName: true,
          recipientPhone: true,
          senderCity: true,
          senderState: true,
          recipientCity: true,
          recipientState: true,
          createdAt: true,
          actualDeliveryAt: true,
          assignedRider: {
            select: { id: true, firstName: true, lastName: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return {
      contact: this.toDto(contact),
      summary: {
        totalShipments,
        asSender,
        asRecipient,
        delivered,
        inTransit,
        failedOrReturned,
        totalDeliveryFees: Number(feeAgg._sum.deliveryFee ?? 0),
        totalInsuranceFees: Number(insuranceAgg._sum.insuranceFee ?? 0),
        totalCodAmount: Number(codAgg._sum.codAmount ?? 0),
        totalDeclaredValue: Number(declaredAgg._sum.declaredValue ?? 0),
        firstShipmentAt: first?.createdAt.toISOString() ?? null,
        lastShipmentAt: last?.createdAt.toISOString() ?? null,
      },
      shipments: {
        data: rows.map((row) => {
          const asSenderRow = phoneMatches(row.senderPhone, contact.phone);
          const asRecipientRow = phoneMatches(
            row.recipientPhone,
            contact.phone,
          );
          const role: 'sender' | 'recipient' | 'both' =
            asSenderRow && asRecipientRow
              ? 'both'
              : asSenderRow
                ? 'sender'
                : 'recipient';
          const counterpart =
            role === 'recipient'
              ? { name: row.senderName, phone: row.senderPhone }
              : role === 'sender'
                ? { name: row.recipientName, phone: row.recipientPhone }
                : {
                    name: `${row.senderName} → ${row.recipientName}`,
                    phone: row.recipientPhone,
                  };
          return {
            id: row.id,
            trackingNumber: row.trackingNumber,
            status: row.status,
            partyRole: role,
            counterpartName: counterpart.name,
            counterpartPhone: counterpart.phone,
            origin: [row.senderCity, row.senderState]
              .filter(Boolean)
              .join(', '),
            destination: [row.recipientCity, row.recipientState]
              .filter(Boolean)
              .join(', '),
            deliveryFee: Number(row.deliveryFee),
            insuranceFee: Number(row.insuranceFee),
            codAmount: Number(row.codAmount),
            declaredValue:
              row.declaredValue == null ? null : Number(row.declaredValue),
            assignedRider: row.assignedRider
              ? {
                  id: row.assignedRider.id,
                  fullName:
                    `${row.assignedRider.firstName} ${row.assignedRider.lastName}`.trim(),
                }
              : null,
            createdAt: row.createdAt.toISOString(),
            actualDeliveryAt: row.actualDeliveryAt?.toISOString() ?? null,
          };
        }),
        meta: {
          total: totalFiltered,
          page,
          limit,
          totalPages: Math.max(1, Math.ceil(totalFiltered / limit)),
        },
      },
    };
  }

  private emptySummary() {
    return {
      totalShipments: 0,
      asSender: 0,
      asRecipient: 0,
      delivered: 0,
      inTransit: 0,
      failedOrReturned: 0,
      totalDeliveryFees: 0,
      totalInsuranceFees: 0,
      totalCodAmount: 0,
      totalDeclaredValue: 0,
      firstShipmentAt: null as string | null,
      lastShipmentAt: null as string | null,
    };
  }

  async create(tenantId: string, input: CreateLogisticsContactInput) {
    const created = await this.prisma.logisticsContact.create({
      data: {
        tenantId,
        role: input.role,
        name: input.name,
        phone: input.phone,
        email: input.email,
        addressLine1: input.addressLine1,
        addressLine2: input.addressLine2,
        landmark: input.landmark,
        city: input.city,
        state: input.state,
        lga: input.lga,
        country: input.country,
        lat: input.lat,
        lng: input.lng,
        notes: input.notes,
        lastUsedAt: new Date(),
      },
    });
    return this.toDto(created);
  }

  async update(
    tenantId: string,
    id: string,
    input: UpdateLogisticsContactInput,
  ) {
    await this.require(tenantId, id);
    const updated = await this.prisma.logisticsContact.update({
      where: { id },
      data: {
        ...input,
        lastUsedAt: new Date(),
      },
    });
    return this.toDto(updated);
  }

  async touch(tenantId: string, id: string) {
    await this.prisma.logisticsContact.updateMany({
      where: { id, tenantId, deletedAt: null },
      data: { lastUsedAt: new Date() },
    });
  }

  async softDelete(tenantId: string, id: string) {
    await this.require(tenantId, id);
    await this.prisma.logisticsContact.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    return { message: 'Contact deleted' };
  }

  async upsertFromParty(
    tenantId: string,
    role: 'sender' | 'recipient' | 'both',
    party: {
      name: string;
      phone: string;
      email?: string;
      addressLine1: string;
      addressLine2?: string;
      landmark?: string;
      city?: string;
      state?: string;
      lga?: string;
      country?: string;
      lat?: number;
      lng?: number;
    },
  ) {
    const existing = await this.prisma.logisticsContact.findFirst({
      where: {
        tenantId,
        deletedAt: null,
        phone: party.phone,
        name: { equals: party.name, mode: 'insensitive' },
      },
    });
    if (existing) {
      const updated = await this.prisma.logisticsContact.update({
        where: { id: existing.id },
        data: {
          role:
            existing.role === 'both' || existing.role === role
              ? existing.role === role
                ? role
                : 'both'
              : 'both',
          email: party.email ?? existing.email,
          addressLine1: party.addressLine1,
          addressLine2: party.addressLine2,
          landmark: party.landmark,
          city: party.city,
          state: party.state,
          lga: party.lga,
          country: party.country ?? existing.country,
          lat: party.lat,
          lng: party.lng,
          lastUsedAt: new Date(),
        },
      });
      return this.toDto(updated);
    }
    return this.create(tenantId, {
      role,
      name: party.name,
      phone: party.phone,
      email: party.email,
      addressLine1: party.addressLine1,
      addressLine2: party.addressLine2,
      landmark: party.landmark,
      city: party.city,
      state: party.state,
      lga: party.lga,
      country: party.country ?? 'NG',
      lat: party.lat,
      lng: party.lng,
    });
  }

  private async require(tenantId: string, id: string) {
    const row = await this.prisma.logisticsContact.findFirst({
      where: { id, tenantId, deletedAt: null },
    });
    if (!row) throw new NotFoundException('Contact not found');
    return row;
  }

  private toDto(row: {
    id: string;
    role: string;
    name: string;
    phone: string;
    email: string | null;
    addressLine1: string;
    addressLine2: string | null;
    landmark: string | null;
    city: string | null;
    state: string | null;
    lga: string | null;
    country: string;
    lat: Prisma.Decimal | null;
    lng: Prisma.Decimal | null;
    notes: string | null;
    lastUsedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: row.id,
      role: row.role,
      name: row.name,
      phone: row.phone,
      email: row.email,
      addressLine1: row.addressLine1,
      addressLine2: row.addressLine2,
      landmark: row.landmark,
      city: row.city,
      state: row.state,
      lga: row.lga,
      country: row.country,
      lat: row.lat == null ? null : Number(row.lat),
      lng: row.lng == null ? null : Number(row.lng),
      notes: row.notes,
      lastUsedAt: row.lastUsedAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }
}
