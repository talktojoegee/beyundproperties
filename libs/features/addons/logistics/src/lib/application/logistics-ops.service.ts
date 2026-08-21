import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, PrismaService } from '@saas/database';
import type {
  CreateLogisticsDeliveryRunInput,
  CreateLogisticsHubInput,
  CreateLogisticsZoneInput,
  ListLogisticsDeliveryRunsInput,
  ListLogisticsDispatchInput,
  ListLogisticsHubsInput,
  ListLogisticsZonesInput,
  MoveShipmentToHubInput,
  SetShipmentZoneInput,
  UpdateLogisticsDeliveryRunInput,
  UpdateLogisticsHubInput,
  UpdateLogisticsZoneInput,
} from '@saas/validation';
import { LogisticsRiderService } from './logistics-rider.service';
import { LogisticsService } from './logistics.service';

@Injectable()
export class LogisticsOpsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly riders: LogisticsRiderService,
    private readonly logistics: LogisticsService,
  ) {}

  // ── Hubs ──────────────────────────────────────────────────────────────────

  async listHubs(tenantId: string, query: ListLogisticsHubsInput) {
    const where: Prisma.LogisticsHubWhereInput = {
      tenantId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { code: { contains: query.search, mode: 'insensitive' } },
              { city: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const skip = (query.page - 1) * query.limit;
    const [total, rows] = await Promise.all([
      this.prisma.logisticsHub.count({ where }),
      this.prisma.logisticsHub.findMany({
        where,
        orderBy: { name: 'asc' },
        skip,
        take: query.limit,
      }),
    ]);
    return {
      data: rows.map((row) => this.toHubDto(row)),
      meta: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  }

  async listHubOptions(tenantId: string) {
    const rows = await this.prisma.logisticsHub.findMany({
      where: { tenantId, status: 'active' },
      orderBy: { name: 'asc' },
      take: 200,
    });
    return rows.map((row) => this.toHubSummary(row));
  }

  async createHub(tenantId: string, input: CreateLogisticsHubInput) {
    const created = await this.prisma.logisticsHub.create({
      data: {
        tenantId,
        name: input.name,
        code: input.code.toUpperCase(),
        phone: input.phone,
        email: input.email,
        addressLine1: input.addressLine1,
        addressLine2: input.addressLine2,
        landmark: input.landmark,
        city: input.city,
        state: input.state,
        lga: input.lga,
        country: input.country,
        managerName: input.managerName,
        status: input.status,
        latitude: input.latitude,
        longitude: input.longitude,
      },
    });
    return this.toHubDto(created);
  }

  async updateHub(
    tenantId: string,
    id: string,
    input: UpdateLogisticsHubInput,
  ) {
    await this.requireHub(tenantId, id);
    const updated = await this.prisma.logisticsHub.update({
      where: { id },
      data: {
        name: input.name,
        code: input.code?.toUpperCase(),
        phone: input.phone,
        email: input.email,
        addressLine1: input.addressLine1,
        addressLine2: input.addressLine2,
        landmark: input.landmark,
        city: input.city,
        state: input.state,
        lga: input.lga,
        country: input.country,
        managerName: input.managerName,
        status: input.status,
        latitude: input.latitude,
        longitude: input.longitude,
      },
    });
    return this.toHubDto(updated);
  }

  // ── Zones ─────────────────────────────────────────────────────────────────

  async listZones(tenantId: string, query: ListLogisticsZonesInput) {
    const where: Prisma.LogisticsZoneWhereInput = {
      tenantId,
      ...(query.isActive === undefined ? {} : { isActive: query.isActive }),
      ...(query.hubId ? { hubId: query.hubId } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { code: { contains: query.search, mode: 'insensitive' } },
              { lga: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const skip = (query.page - 1) * query.limit;
    const [total, rows] = await Promise.all([
      this.prisma.logisticsZone.count({ where }),
      this.prisma.logisticsZone.findMany({
        where,
        include: { hub: true },
        orderBy: { name: 'asc' },
        skip,
        take: query.limit,
      }),
    ]);
    return {
      data: rows.map((row) => this.toZoneDto(row)),
      meta: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  }

  async listZoneOptions(tenantId: string) {
    const rows = await this.prisma.logisticsZone.findMany({
      where: { tenantId, isActive: true },
      orderBy: { name: 'asc' },
      take: 200,
    });
    return rows.map((row) => this.toZoneSummary(row));
  }

  async createZone(tenantId: string, input: CreateLogisticsZoneInput) {
    if (input.hubId) {
      await this.requireHub(tenantId, input.hubId);
    }
    const created = await this.prisma.logisticsZone.create({
      data: {
        tenantId,
        name: input.name,
        code: input.code.toUpperCase(),
        state: input.state,
        lga: input.lga,
        coverageDescription: input.coverageDescription,
        baseDeliveryFee: input.baseDeliveryFee,
        additionalFee: input.additionalFee,
        estimatedHours: input.estimatedHours,
        hubId: input.hubId,
        isActive: input.isActive,
      },
      include: { hub: true },
    });
    return this.toZoneDto(created);
  }

  async updateZone(
    tenantId: string,
    id: string,
    input: UpdateLogisticsZoneInput,
  ) {
    await this.requireZone(tenantId, id);
    if (input.hubId) {
      await this.requireHub(tenantId, input.hubId);
    }
    const updated = await this.prisma.logisticsZone.update({
      where: { id },
      data: {
        name: input.name,
        code: input.code?.toUpperCase(),
        state: input.state,
        lga: input.lga,
        coverageDescription: input.coverageDescription,
        baseDeliveryFee: input.baseDeliveryFee,
        additionalFee: input.additionalFee,
        estimatedHours: input.estimatedHours,
        hubId: input.hubId,
        isActive: input.isActive,
      },
      include: { hub: true },
    });
    return this.toZoneDto(updated);
  }

  // ── Dispatch ──────────────────────────────────────────────────────────────

  async getDispatchBoard(tenantId: string) {
    const [
      pendingPickup,
      readyForDispatch,
      outForDelivery,
      unassigned,
      availableRiders,
      activeRuns,
    ] = await Promise.all([
      this.prisma.logisticsShipment.count({
        where: {
          tenantId,
          status: {
            in: ['awaiting_pickup', 'rider_assigned', 'pickup_in_progress'],
          },
        },
      }),
      this.prisma.logisticsShipment.count({
        where: {
          tenantId,
          status: {
            in: [
              'picked_up',
              'at_origin_hub',
              'in_transit',
              'at_destination_hub',
              'assigned_for_delivery',
            ],
          },
        },
      }),
      this.prisma.logisticsShipment.count({
        where: {
          tenantId,
          status: { in: ['out_for_delivery', 'delivery_attempted'] },
        },
      }),
      this.prisma.logisticsShipment.count({
        where: {
          tenantId,
          assignedRiderId: null,
          status: {
            in: [
              'awaiting_pickup',
              'picked_up',
              'at_destination_hub',
              'assigned_for_delivery',
              'delivery_failed',
              'rescheduled',
            ],
          },
        },
      }),
      this.prisma.logisticsRider.count({
        where: {
          tenantId,
          deletedAt: null,
          status: { in: ['available', 'active'] },
        },
      }),
      this.prisma.logisticsDeliveryRun.count({
        where: {
          tenantId,
          status: { in: ['draft', 'assigned', 'in_progress'] },
        },
      }),
    ]);

    return {
      pendingPickup,
      readyForDispatch,
      outForDelivery,
      unassigned,
      availableRiders,
      activeRuns,
    };
  }

  async listDispatchQueue(tenantId: string, query: ListLogisticsDispatchInput) {
    const where: Prisma.LogisticsShipmentWhereInput = {
      tenantId,
      status: query.status
        ? query.status
        : {
            in: [
              'awaiting_pickup',
              'rider_assigned',
              'pickup_in_progress',
              'picked_up',
              'at_origin_hub',
              'in_transit',
              'at_destination_hub',
              'assigned_for_delivery',
              'out_for_delivery',
              'delivery_attempted',
              'delivery_failed',
              'rescheduled',
            ],
          },
      ...(query.hubId ? { currentHubId: query.hubId } : {}),
      ...(query.zoneId ? { destinationZoneId: query.zoneId } : {}),
      ...(query.riderId ? { assignedRiderId: query.riderId } : {}),
      ...(query.unassignedOnly ? { assignedRiderId: null } : {}),
      ...(query.search
        ? {
            OR: [
              {
                trackingNumber: { contains: query.search, mode: 'insensitive' },
              },
              {
                recipientName: { contains: query.search, mode: 'insensitive' },
              },
              {
                recipientPhone: { contains: query.search, mode: 'insensitive' },
              },
            ],
          }
        : {}),
    };

    const skip = (query.page - 1) * query.limit;
    const [total, rows] = await Promise.all([
      this.prisma.logisticsShipment.count({ where }),
      this.prisma.logisticsShipment.findMany({
        where,
        include: {
          items: true,
          assignedRider: true,
          currentHub: true,
          destinationZone: true,
        },
        orderBy: [{ priority: 'desc' }, { createdAt: 'asc' }],
        skip,
        take: query.limit,
      }),
    ]);

    return {
      data: rows.map((row) => this.logistics.toShipmentDtoPublic(row)),
      meta: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  }

  async moveShipmentToHub(
    tenantId: string,
    shipmentId: string,
    membershipId: string | undefined,
    input: MoveShipmentToHubInput,
  ) {
    const hub = await this.requireHub(tenantId, input.hubId);
    const shipment = await this.prisma.logisticsShipment.findFirst({
      where: { id: shipmentId, tenantId },
    });
    if (!shipment) {
      throw new NotFoundException('Shipment not found');
    }

    const from = shipment.status;
    let next = from;
    if (from === 'picked_up' || from === 'in_transit') {
      next = from === 'picked_up' ? 'at_origin_hub' : 'at_destination_hub';
    } else if (from === 'at_origin_hub') {
      next = 'in_transit';
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.logisticsShipment.update({
        where: { id: shipmentId },
        data: {
          currentHubId: hub.id,
          status: next as typeof shipment.status,
          currentLocation: input.location ?? `${hub.name} (${hub.code})`,
        },
      });
      await tx.logisticsTrackingEvent.create({
        data: {
          tenantId,
          shipmentId,
          previousStatus: from,
          newStatus: next as typeof shipment.status,
          location: input.location ?? hub.name,
          notes: input.notes ?? `Moved to hub ${hub.name}`,
          actorMembershipId: membershipId,
        },
      });
    });
    return this.logistics.getShipment(tenantId, shipmentId);
  }

  async setShipmentZone(
    tenantId: string,
    shipmentId: string,
    input: SetShipmentZoneInput,
  ) {
    const shipment = await this.prisma.logisticsShipment.findFirst({
      where: { id: shipmentId, tenantId },
    });
    if (!shipment) {
      throw new NotFoundException('Shipment not found');
    }
    if (input.zoneId) {
      await this.requireZone(tenantId, input.zoneId);
    }
    await this.prisma.logisticsShipment.update({
      where: { id: shipmentId },
      data: { destinationZoneId: input.zoneId },
    });
    return this.logistics.getShipment(tenantId, shipmentId);
  }

  // ── Delivery runs ─────────────────────────────────────────────────────────

  async listRuns(tenantId: string, query: ListLogisticsDeliveryRunsInput) {
    const where: Prisma.LogisticsDeliveryRunWhereInput = {
      tenantId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.riderId ? { riderId: query.riderId } : {}),
      ...(query.search
        ? { runNumber: { contains: query.search, mode: 'insensitive' } }
        : {}),
    };
    const skip = (query.page - 1) * query.limit;
    const [total, rows] = await Promise.all([
      this.prisma.logisticsDeliveryRun.count({ where }),
      this.prisma.logisticsDeliveryRun.findMany({
        where,
        include: {
          rider: true,
          hub: true,
          shipments: {
            include: { shipment: true },
            orderBy: { sortOrder: 'asc' },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: query.limit,
      }),
    ]);
    return {
      data: rows.map((row) => this.toRunDto(row)),
      meta: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  }

  async getRun(tenantId: string, id: string) {
    const row = await this.prisma.logisticsDeliveryRun.findFirst({
      where: { id, tenantId },
      include: {
        rider: true,
        hub: true,
        shipments: {
          include: { shipment: true },
          orderBy: { sortOrder: 'asc' },
        },
      },
    });
    if (!row) {
      throw new NotFoundException('Delivery run not found');
    }
    return this.toRunDto(row);
  }

  async createRun(tenantId: string, input: CreateLogisticsDeliveryRunInput) {
    if (input.riderId) {
      await this.riders.requireRider(tenantId, input.riderId);
    }
    if (input.hubId) {
      await this.requireHub(tenantId, input.hubId);
    }

    const shipments = await this.prisma.logisticsShipment.findMany({
      where: { tenantId, id: { in: input.shipmentIds } },
    });
    if (shipments.length !== input.shipmentIds.length) {
      throw new BadRequestException('One or more shipments were not found');
    }

    const runNumber = await this.nextRunNumber(tenantId);

    const created = await this.prisma.$transaction(async (tx) => {
      const run = await tx.logisticsDeliveryRun.create({
        data: {
          tenantId,
          runNumber,
          status: input.riderId ? 'assigned' : 'draft',
          riderId: input.riderId,
          hubId: input.hubId,
          vehicleLabel: input.vehicleLabel,
          notes: input.notes,
          shipments: {
            create: input.shipmentIds.map((shipmentId, index) => ({
              tenantId,
              shipmentId,
              sortOrder: index,
            })),
          },
        },
        include: {
          rider: true,
          hub: true,
          shipments: {
            include: { shipment: true },
            orderBy: { sortOrder: 'asc' },
          },
        },
      });

      if (input.riderId) {
        for (const shipment of shipments) {
          if (
            [
              'awaiting_pickup',
              'picked_up',
              'at_destination_hub',
              'assigned_for_delivery',
              'delivery_failed',
              'rescheduled',
            ].includes(shipment.status)
          ) {
            await tx.logisticsShipment.update({
              where: { id: shipment.id },
              data: {
                assignedRiderId: input.riderId,
                status:
                  shipment.status === 'awaiting_pickup'
                    ? 'rider_assigned'
                    : shipment.status === 'at_destination_hub' ||
                        shipment.status === 'delivery_failed' ||
                        shipment.status === 'rescheduled'
                      ? 'assigned_for_delivery'
                      : shipment.status,
              },
            });
          }
        }
        await tx.logisticsRider.update({
          where: { id: input.riderId },
          data: { status: 'busy' },
        });
      }

      return run.id;
    });

    return this.getRun(tenantId, created as string);
  }

  async updateRun(
    tenantId: string,
    id: string,
    input: UpdateLogisticsDeliveryRunInput,
  ) {
    const existing = await this.getRun(tenantId, id);
    if (input.riderId) {
      await this.riders.requireRider(tenantId, input.riderId);
    }
    if (input.hubId) {
      await this.requireHub(tenantId, input.hubId);
    }

    await this.prisma.$transaction(async (tx) => {
      if (input.shipmentIds) {
        await tx.logisticsDeliveryRunShipment.deleteMany({
          where: { runId: id, tenantId },
        });
        await tx.logisticsDeliveryRunShipment.createMany({
          data: input.shipmentIds.map((shipmentId, index) => ({
            tenantId,
            runId: id,
            shipmentId,
            sortOrder: index,
          })),
        });
      }

      await tx.logisticsDeliveryRun.update({
        where: { id },
        data: {
          status: input.status,
          riderId: input.riderId === undefined ? undefined : input.riderId,
          hubId: input.hubId === undefined ? undefined : input.hubId,
          vehicleLabel:
            input.vehicleLabel === undefined ? undefined : input.vehicleLabel,
          notes: input.notes === undefined ? undefined : input.notes,
          startedAt:
            input.status === 'in_progress' && !existing.startedAt
              ? new Date()
              : undefined,
          completedAt: input.status === 'completed' ? new Date() : undefined,
        },
      });
    });

    return this.getRun(tenantId, id);
  }

  async startRun(tenantId: string, id: string) {
    return this.updateRun(tenantId, id, { status: 'in_progress' });
  }

  async completeRun(tenantId: string, id: string) {
    const run = await this.getRun(tenantId, id);
    const shipmentIds = run.shipments.map((item) => item.id);
    const delivered = await this.prisma.logisticsShipment.count({
      where: { tenantId, id: { in: shipmentIds }, status: 'delivered' },
    });
    const failed = await this.prisma.logisticsShipment.count({
      where: {
        tenantId,
        id: { in: shipmentIds },
        status: { in: ['delivery_failed', 'returned'] },
      },
    });
    const cod = await this.prisma.logisticsShipment.aggregate({
      where: {
        tenantId,
        id: { in: shipmentIds },
        codStatus: { in: ['collected', 'settled'] },
      },
      _sum: { codAmount: true },
    });

    await this.prisma.logisticsDeliveryRun.update({
      where: { id },
      data: {
        status: 'completed',
        completedAt: new Date(),
        successfulCount: delivered,
        failedCount: failed,
        codCollectedAmount: Number(cod._sum.codAmount ?? 0),
      },
    });

    if (run.riderId) {
      await this.prisma.logisticsRider.update({
        where: { id: run.riderId },
        data: { status: 'available' },
      });
    }

    return this.getRun(tenantId, id);
  }

  private async nextRunNumber(tenantId: string) {
    const today = new Date();
    const dateKey = [
      today.getUTCFullYear(),
      String(today.getUTCMonth() + 1).padStart(2, '0'),
      String(today.getUTCDate()).padStart(2, '0'),
    ].join('');
    const count = await this.prisma.logisticsDeliveryRun.count({
      where: {
        tenantId,
        runNumber: { startsWith: `RUN-${dateKey}-` },
      },
    });
    return `RUN-${dateKey}-${String(count + 1).padStart(3, '0')}`;
  }

  private async requireHub(tenantId: string, id: string) {
    const row = await this.prisma.logisticsHub.findFirst({
      where: { id, tenantId },
    });
    if (!row) throw new NotFoundException('Hub not found');
    return row;
  }

  private async requireZone(tenantId: string, id: string) {
    const row = await this.prisma.logisticsZone.findFirst({
      where: { id, tenantId },
    });
    if (!row) throw new NotFoundException('Zone not found');
    return row;
  }

  private toHubSummary(row: {
    id: string;
    name: string;
    code: string;
    status: string;
    city: string | null;
    state: string | null;
  }) {
    return {
      id: row.id,
      name: row.name,
      code: row.code,
      status: row.status,
      city: row.city,
      state: row.state,
    };
  }

  private toHubDto(row: {
    id: string;
    name: string;
    code: string;
    status: string;
    phone: string | null;
    email: string | null;
    addressLine1: string;
    addressLine2: string | null;
    landmark: string | null;
    city: string | null;
    state: string | null;
    lga: string | null;
    country: string;
    managerName: string | null;
    latitude: Prisma.Decimal | null;
    longitude: Prisma.Decimal | null;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      ...this.toHubSummary(row),
      phone: row.phone,
      email: row.email,
      addressLine1: row.addressLine1,
      addressLine2: row.addressLine2,
      landmark: row.landmark,
      lga: row.lga,
      country: row.country,
      managerName: row.managerName,
      latitude: row.latitude == null ? null : Number(row.latitude),
      longitude: row.longitude == null ? null : Number(row.longitude),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private toZoneSummary(row: {
    id: string;
    name: string;
    code: string;
    isActive: boolean;
    baseDeliveryFee: Prisma.Decimal;
  }) {
    return {
      id: row.id,
      name: row.name,
      code: row.code,
      isActive: row.isActive,
      baseDeliveryFee: Number(row.baseDeliveryFee),
    };
  }

  private toZoneDto(row: {
    id: string;
    name: string;
    code: string;
    isActive: boolean;
    baseDeliveryFee: Prisma.Decimal;
    additionalFee: Prisma.Decimal;
    state: string | null;
    lga: string | null;
    coverageDescription: string | null;
    estimatedHours: number | null;
    hubId: string | null;
    hub: {
      id: string;
      name: string;
      code: string;
      status: string;
      city: string | null;
      state: string | null;
    } | null;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      ...this.toZoneSummary(row),
      state: row.state,
      lga: row.lga,
      coverageDescription: row.coverageDescription,
      additionalFee: Number(row.additionalFee),
      estimatedHours: row.estimatedHours,
      hubId: row.hubId,
      hub: row.hub ? this.toHubSummary(row.hub) : null,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private toRunDto(row: {
    id: string;
    runNumber: string;
    status: string;
    riderId: string | null;
    hubId: string | null;
    vehicleLabel: string | null;
    notes: string | null;
    startedAt: Date | null;
    completedAt: Date | null;
    distanceKm: Prisma.Decimal | null;
    successfulCount: number;
    failedCount: number;
    codCollectedAmount: Prisma.Decimal;
    createdAt: Date;
    updatedAt: Date;
    rider: {
      id: string;
      firstName: string;
      lastName: string;
      phone: string;
      status: string;
      vehicleType: string;
    } | null;
    hub: {
      id: string;
      name: string;
      code: string;
      status: string;
      city: string | null;
      state: string | null;
    } | null;
    shipments: Array<{
      sortOrder: number;
      shipment: {
        id: string;
        trackingNumber: string;
        status: string;
        recipientName: string;
      };
    }>;
  }) {
    return {
      id: row.id,
      runNumber: row.runNumber,
      status: row.status,
      riderId: row.riderId,
      rider: row.rider ? this.riders.toSummary(row.rider) : null,
      hubId: row.hubId,
      hub: row.hub ? this.toHubSummary(row.hub) : null,
      vehicleLabel: row.vehicleLabel,
      notes: row.notes,
      startedAt: row.startedAt?.toISOString() ?? null,
      completedAt: row.completedAt?.toISOString() ?? null,
      distanceKm: row.distanceKm == null ? null : Number(row.distanceKm),
      successfulCount: row.successfulCount,
      failedCount: row.failedCount,
      codCollectedAmount: Number(row.codCollectedAmount),
      shipmentCount: row.shipments.length,
      shipments: row.shipments.map((link) => ({
        id: link.shipment.id,
        trackingNumber: link.shipment.trackingNumber,
        status: link.shipment.status,
        recipientName: link.shipment.recipientName,
        sortOrder: link.sortOrder,
      })),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }
}
