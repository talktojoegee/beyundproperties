import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, PrismaService } from '@saas/database';
import {
  getLogisticsStatusLabel,
  type LogisticsShipmentStatus,
} from '@saas/constants';
import type {
  AssignLogisticsRiderInput,
  CreateLogisticsShipmentInput,
  FailLogisticsDeliveryInput,
  ListLogisticsShipmentsInput,
  LogisticsShipmentActionInput,
  ReturnLogisticsShipmentInput,
  TransitionLogisticsShipmentInput,
  UpdateLogisticsSettingsInput,
  UpdateLogisticsShipmentInput,
} from '@saas/validation';
import { LogisticsStateMachine } from '../domain/logistics-state-machine';
import { LogisticsContactService } from './logistics-contact.service';
import { LogisticsRiderService } from './logistics-rider.service';

function decimalToNumber(
  value: Prisma.Decimal | null | undefined,
): number | null {
  if (value == null) return null;
  return Number(value);
}

function decimalToNumberRequired(value: Prisma.Decimal): number {
  return Number(value);
}

const shipmentInclude = {
  items: true,
  assignedRider: true,
  currentHub: true,
  destinationZone: true,
  events: { orderBy: { createdAt: 'asc' as const } },
} satisfies Prisma.LogisticsShipmentInclude;

const shipmentListInclude = {
  items: true,
  assignedRider: true,
  currentHub: true,
  destinationZone: true,
} satisfies Prisma.LogisticsShipmentInclude;

type ShipmentRow = Prisma.LogisticsShipmentGetPayload<{
  include: typeof shipmentInclude;
}>;

type ShipmentListRow = Prisma.LogisticsShipmentGetPayload<{
  include: typeof shipmentListInclude;
}>;

@Injectable()
export class LogisticsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stateMachine: LogisticsStateMachine,
    private readonly riders: LogisticsRiderService,
    private readonly contacts: LogisticsContactService,
  ) {}

  async getOverview(
    tenantId: string,
    query: {
      dateFrom?: string;
      dateTo?: string;
      riderId?: string;
    } = {},
  ) {
    const shipmentScope: Prisma.LogisticsShipmentWhereInput = {
      tenantId,
      ...(query.riderId ? { assignedRiderId: query.riderId } : {}),
      ...(query.dateFrom || query.dateTo
        ? {
            createdAt: {
              ...(query.dateFrom ? { gte: new Date(query.dateFrom) } : {}),
              ...(query.dateTo ? { lte: new Date(query.dateTo) } : {}),
            },
          }
        : {}),
    };
    const commissionScope: Prisma.LogisticsRiderCommissionWhereInput = {
      tenantId,
      ...(query.riderId ? { riderId: query.riderId } : {}),
      ...(query.dateFrom || query.dateTo
        ? {
            earnedAt: {
              ...(query.dateFrom ? { gte: new Date(query.dateFrom) } : {}),
              ...(query.dateTo ? { lte: new Date(query.dateTo) } : {}),
            },
          }
        : {}),
    };

    const [
      groups,
      revenueAgg,
      codPending,
      codCollected,
      codPendingMoney,
      codCollectedMoney,
      codSettledMoney,
      openHeldShipments,
      remittedOnOpen,
      commissionGroups,
      activeRiders,
      activeHubs,
      activeZones,
    ] = await Promise.all([
      this.prisma.logisticsShipment.groupBy({
        by: ['status'],
        where: shipmentScope,
        _count: { _all: true },
      }),
      this.prisma.logisticsShipment.aggregate({
        where: { ...shipmentScope, status: 'delivered' },
        _sum: { deliveryFee: true, insuranceFee: true },
      }),
      this.prisma.logisticsShipment.count({
        where: { ...shipmentScope, codStatus: 'pending' },
      }),
      this.prisma.logisticsShipment.count({
        where: {
          ...shipmentScope,
          codStatus: { in: ['collected', 'partially_collected', 'settled'] },
        },
      }),
      this.prisma.logisticsShipment.aggregate({
        where: {
          ...shipmentScope,
          codStatus: { in: ['pending', 'assigned'] },
          codAmount: { gt: 0 },
        },
        _sum: { codAmount: true },
      }),
      this.prisma.logisticsShipment.aggregate({
        where: {
          ...shipmentScope,
          codStatus: { in: ['collected', 'partially_collected'] },
        },
        _sum: { codCollectedAmount: true },
      }),
      this.prisma.logisticsShipment.aggregate({
        where: { ...shipmentScope, codStatus: 'settled' },
        _sum: { codCollectedAmount: true },
      }),
      this.prisma.logisticsShipment.findMany({
        where: {
          ...shipmentScope,
          codStatus: { in: ['collected', 'partially_collected'] },
          codCollectedAmount: { gt: 0 },
        },
        select: { id: true, codCollectedAmount: true },
      }),
      this.prisma.logisticsCodTransaction.groupBy({
        by: ['shipmentId'],
        where: {
          tenantId,
          type: 'remittance',
          status: 'completed',
        },
        _sum: { amount: true },
      }),
      this.prisma.logisticsRiderCommission.groupBy({
        by: ['status'],
        where: commissionScope,
        _sum: { amount: true },
      }),
      this.prisma.logisticsRider.count({
        where: {
          tenantId,
          deletedAt: null,
          status: { in: ['available', 'busy', 'active'] },
        },
      }),
      this.prisma.logisticsHub.count({
        where: { tenantId, status: 'active' },
      }),
      this.prisma.logisticsZone.count({
        where: { tenantId, isActive: true },
      }),
    ]);

    const byStatus: Record<string, number> = {};
    let totalShipments = 0;
    for (const row of groups) {
      byStatus[row.status] = row._count._all;
      totalShipments += row._count._all;
    }

    const deliveryFeeRevenue = Number(revenueAgg._sum.deliveryFee ?? 0);
    const insuranceFeeRevenue = Number(revenueAgg._sum.insuranceFee ?? 0);
    const remittedByShipment = new Map(
      remittedOnOpen.map((row) => [
        row.shipmentId,
        Number(row._sum.amount ?? 0),
      ]),
    );
    const codOutstandingHeld = openHeldShipments.reduce((total, row) => {
      const collected = Number(row.codCollectedAmount);
      const remitted = remittedByShipment.get(row.id) ?? 0;
      return total + Math.max(0, collected - remitted);
    }, 0);

    const commissionByStatus: Record<string, number> = {};
    for (const row of commissionGroups) {
      commissionByStatus[row.status] = Number(row._sum.amount ?? 0);
    }

    return {
      totalShipments,
      byStatus,
      pendingPickup:
        (byStatus['awaiting_pickup'] ?? 0) +
        (byStatus['rider_assigned'] ?? 0) +
        (byStatus['pickup_in_progress'] ?? 0),
      inTransit:
        (byStatus['picked_up'] ?? 0) +
        (byStatus['at_origin_hub'] ?? 0) +
        (byStatus['in_transit'] ?? 0) +
        (byStatus['at_destination_hub'] ?? 0),
      outForDelivery:
        (byStatus['assigned_for_delivery'] ?? 0) +
        (byStatus['out_for_delivery'] ?? 0) +
        (byStatus['delivery_attempted'] ?? 0),
      delivered: byStatus['delivered'] ?? 0,
      failed: byStatus['delivery_failed'] ?? 0,
      returned: byStatus['returned'] ?? 0,
      cancelled: byStatus['cancelled'] ?? 0,
      codPending,
      codCollected,
      revenue: deliveryFeeRevenue + insuranceFeeRevenue,
      deliveryFeeRevenue,
      insuranceFeeRevenue,
      codPendingAmount: Number(codPendingMoney._sum.codAmount ?? 0),
      codCollectedAmount: Number(
        codCollectedMoney._sum.codCollectedAmount ?? 0,
      ),
      codSettledAmount: Number(codSettledMoney._sum.codCollectedAmount ?? 0),
      codOutstandingHeld,
      commissionPendingAmount: commissionByStatus['pending'] ?? 0,
      commissionApprovedAmount: commissionByStatus['approved'] ?? 0,
      commissionPaidAmount: commissionByStatus['paid'] ?? 0,
      activeRiders,
      activeHubs,
      activeZones,
    };
  }

  async listShipments(tenantId: string, query: ListLogisticsShipmentsInput) {
    const where: Prisma.LogisticsShipmentWhereInput = {
      tenantId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.priority ? { priority: query.priority } : {}),
      ...(query.paymentStatus ? { paymentStatus: query.paymentStatus } : {}),
      ...(query.codStatus ? { codStatus: query.codStatus } : {}),
      ...(query.riderId ? { assignedRiderId: query.riderId } : {}),
      ...(query.dateFrom || query.dateTo
        ? {
            createdAt: {
              ...(query.dateFrom ? { gte: new Date(query.dateFrom) } : {}),
              ...(query.dateTo ? { lte: new Date(query.dateTo) } : {}),
            },
          }
        : {}),
      ...(query.search
        ? {
            OR: [
              {
                trackingNumber: {
                  contains: query.search,
                  mode: 'insensitive',
                },
              },
              {
                shipmentReference: {
                  contains: query.search,
                  mode: 'insensitive',
                },
              },
              {
                orderReference: {
                  contains: query.search,
                  mode: 'insensitive',
                },
              },
              {
                recipientName: {
                  contains: query.search,
                  mode: 'insensitive',
                },
              },
              {
                recipientPhone: {
                  contains: query.search,
                  mode: 'insensitive',
                },
              },
              {
                senderName: {
                  contains: query.search,
                  mode: 'insensitive',
                },
              },
              {
                senderPhone: {
                  contains: query.search,
                  mode: 'insensitive',
                },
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
        include: shipmentListInclude,
        orderBy: { createdAt: 'desc' },
        skip,
        take: query.limit,
      }),
    ]);

    return {
      data: rows.map((row) => this.toShipmentDto(row)),
      meta: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  }

  async getShipment(tenantId: string, id: string) {
    const row = await this.prisma.logisticsShipment.findFirst({
      where: { id, tenantId },
      include: shipmentInclude,
    });
    if (!row) {
      throw new NotFoundException('Shipment not found');
    }
    return this.toShipmentDto(row, true);
  }

  async createShipment(
    tenantId: string,
    membershipId: string | undefined,
    input: CreateLogisticsShipmentInput,
  ) {
    const settings = await this.ensureSettings(tenantId);

    if (settings.requireWeight && input.weightKg == null) {
      throw new BadRequestException('Weight is required');
    }
    if (
      settings.requireDimensions &&
      (input.lengthCm == null ||
        input.widthCm == null ||
        input.heightCm == null)
    ) {
      throw new BadRequestException('Package dimensions are required');
    }
    if (!settings.allowCod && input.codAmount > 0) {
      throw new BadRequestException('COD is disabled for this tenant');
    }

    const awaitingStatus: LogisticsShipmentStatus = input.publish
      ? 'awaiting_pickup'
      : 'draft';

    const shipment = await this.prisma.$transaction(async (tx) => {
      const trackingNumber = await this.nextTrackingNumber(tx, tenantId);
      const codStatus =
        input.codAmount > 0
          ? ('pending' as const)
          : ('not_applicable' as const);

      const created = await tx.logisticsShipment.create({
        data: {
          tenantId,
          trackingNumber,
          shipmentReference: input.shipmentReference,
          orderReference: input.orderReference,
          status: awaitingStatus,
          priority: input.priority,
          packageType: input.packageType,
          packageDescription: input.packageDescription,
          quantity: input.quantity,
          weightKg: input.weightKg,
          lengthCm: input.lengthCm,
          widthCm: input.widthCm,
          heightCm: input.heightCm,
          declaredValue: input.declaredValue,
          deliveryFee: input.deliveryFee,
          insuranceFee: input.insuranceFee,
          codAmount: input.codAmount,
          paymentStatus: input.deliveryFee > 0 ? 'unpaid' : 'not_applicable',
          codStatus,
          currencyCode: input.currencyCode || settings.currencyCode,
          currentLocation: input.sender.city ?? input.sender.state ?? null,
          senderName: input.sender.name,
          senderPhone: input.sender.phone,
          senderEmail: input.sender.email,
          senderAddressLine1: input.sender.addressLine1,
          senderAddressLine2: input.sender.addressLine2,
          senderLandmark: input.sender.landmark,
          senderCity: input.sender.city,
          senderState: input.sender.state,
          senderLga: input.sender.lga,
          senderCountry: input.sender.country,
          senderLat: input.sender.lat,
          senderLng: input.sender.lng,
          recipientName: input.recipient.name,
          recipientPhone: input.recipient.phone,
          recipientEmail: input.recipient.email,
          recipientAddressLine1: input.recipient.addressLine1,
          recipientAddressLine2: input.recipient.addressLine2,
          recipientLandmark: input.recipient.landmark,
          recipientCity: input.recipient.city,
          recipientState: input.recipient.state,
          recipientLga: input.recipient.lga,
          recipientCountry: input.recipient.country,
          recipientLat: input.recipient.lat,
          recipientLng: input.recipient.lng,
          pickupAt: input.pickupAt ? new Date(input.pickupAt) : null,
          expectedDeliveryAt: input.expectedDeliveryAt
            ? new Date(input.expectedDeliveryAt)
            : null,
          notes: input.notes,
          specialInstructions: input.specialInstructions,
          createdByMembershipId: membershipId,
          items: input.items?.length
            ? {
                create: input.items.map((item) => ({
                  tenantId,
                  description: item.description,
                  quantity: item.quantity,
                  weightKg: item.weightKg,
                  declaredValue: item.declaredValue,
                })),
              }
            : undefined,
        },
        include: shipmentInclude,
      });

      if (awaitingStatus === 'awaiting_pickup') {
        await tx.logisticsTrackingEvent.create({
          data: {
            tenantId,
            shipmentId: created.id,
            previousStatus: null,
            newStatus: 'created',
            location: created.currentLocation,
            notes: 'Shipment created',
            actorMembershipId: membershipId,
          },
        });
        await tx.logisticsTrackingEvent.create({
          data: {
            tenantId,
            shipmentId: created.id,
            previousStatus: 'created',
            newStatus: 'awaiting_pickup',
            location: created.currentLocation,
            notes: 'Awaiting pickup',
            actorMembershipId: membershipId,
          },
        });
      } else {
        await tx.logisticsTrackingEvent.create({
          data: {
            tenantId,
            shipmentId: created.id,
            previousStatus: null,
            newStatus: 'draft',
            notes: 'Draft shipment saved',
            actorMembershipId: membershipId,
          },
        });
      }

      return tx.logisticsShipment.findFirstOrThrow({
        where: { id: created.id, tenantId },
        include: shipmentInclude,
      });
    });

    if (input.saveSenderContact) {
      await this.contacts.upsertFromParty(tenantId, 'sender', input.sender);
    }
    if (input.saveRecipientContact) {
      await this.contacts.upsertFromParty(
        tenantId,
        'recipient',
        input.recipient,
      );
    }

    return this.toShipmentDto(shipment, true);
  }

  async updateShipment(
    tenantId: string,
    id: string,
    input: UpdateLogisticsShipmentInput,
  ) {
    const existing = await this.requireShipment(tenantId, id);
    if (['delivered', 'cancelled', 'lost'].includes(existing.status)) {
      throw new BadRequestException(
        `Cannot edit a shipment in status "${existing.status}"`,
      );
    }

    const updated = await this.prisma.logisticsShipment.update({
      where: { id },
      data: {
        shipmentReference: input.shipmentReference,
        orderReference: input.orderReference,
        priority: input.priority,
        packageType: input.packageType,
        packageDescription: input.packageDescription,
        quantity: input.quantity,
        weightKg: input.weightKg,
        lengthCm: input.lengthCm,
        widthCm: input.widthCm,
        heightCm: input.heightCm,
        declaredValue: input.declaredValue,
        deliveryFee: input.deliveryFee,
        insuranceFee: input.insuranceFee,
        codAmount: input.codAmount,
        notes: input.notes,
        specialInstructions: input.specialInstructions,
        pickupAt:
          input.pickupAt === undefined
            ? undefined
            : input.pickupAt
              ? new Date(input.pickupAt)
              : null,
        expectedDeliveryAt:
          input.expectedDeliveryAt === undefined
            ? undefined
            : input.expectedDeliveryAt
              ? new Date(input.expectedDeliveryAt)
              : null,
        ...(input.sender
          ? {
              senderName: input.sender.name,
              senderPhone: input.sender.phone,
              senderEmail: input.sender.email,
              senderAddressLine1: input.sender.addressLine1,
              senderAddressLine2: input.sender.addressLine2,
              senderLandmark: input.sender.landmark,
              senderCity: input.sender.city,
              senderState: input.sender.state,
              senderLga: input.sender.lga,
              senderCountry: input.sender.country,
              senderLat: input.sender.lat,
              senderLng: input.sender.lng,
            }
          : {}),
        ...(input.recipient
          ? {
              recipientName: input.recipient.name,
              recipientPhone: input.recipient.phone,
              recipientEmail: input.recipient.email,
              recipientAddressLine1: input.recipient.addressLine1,
              recipientAddressLine2: input.recipient.addressLine2,
              recipientLandmark: input.recipient.landmark,
              recipientCity: input.recipient.city,
              recipientState: input.recipient.state,
              recipientLga: input.recipient.lga,
              recipientCountry: input.recipient.country,
              recipientLat: input.recipient.lat,
              recipientLng: input.recipient.lng,
            }
          : {}),
        ...(input.codAmount !== undefined
          ? {
              codStatus:
                input.codAmount > 0
                  ? existing.codStatus === 'not_applicable'
                    ? 'pending'
                    : existing.codStatus
                  : 'not_applicable',
            }
          : {}),
      },
      include: shipmentInclude,
    });

    return this.toShipmentDto(updated, true);
  }

  async transitionShipment(
    tenantId: string,
    id: string,
    membershipId: string | undefined,
    input: TransitionLogisticsShipmentInput,
  ) {
    const existing = await this.requireShipment(tenantId, id);
    const from = existing.status as LogisticsShipmentStatus;
    const to = input.status as LogisticsShipmentStatus;
    this.stateMachine.assertTransition(from, to);

    const updated = await this.prisma.$transaction(async (tx) => {
      const shipment = await tx.logisticsShipment.update({
        where: { id },
        data: {
          status: to,
          currentLocation: input.location ?? existing.currentLocation,
          failureReason:
            to === 'delivery_failed' || to === 'returned'
              ? (input.reason ?? existing.failureReason)
              : existing.failureReason,
          actualDeliveryAt:
            to === 'delivered' ? new Date() : existing.actualDeliveryAt,
          pickupAt:
            to === 'picked_up' && !existing.pickupAt
              ? new Date()
              : existing.pickupAt,
        },
      });

      await tx.logisticsTrackingEvent.create({
        data: {
          tenantId,
          shipmentId: id,
          previousStatus: from,
          newStatus: to,
          location: input.location,
          reason: input.reason,
          notes: input.notes,
          actorMembershipId: membershipId,
          latitude: input.latitude,
          longitude: input.longitude,
        },
      });

      return tx.logisticsShipment.findFirstOrThrow({
        where: { id: shipment.id, tenantId },
        include: shipmentInclude,
      });
    });

    return this.toShipmentDto(updated, true);
  }

  async assignRider(
    tenantId: string,
    id: string,
    membershipId: string | undefined,
    input: AssignLogisticsRiderInput,
  ) {
    const existing = await this.requireShipment(tenantId, id);
    const rider = await this.riders.requireRider(tenantId, input.riderId);
    const from = existing.status as LogisticsShipmentStatus;

    const assignable: LogisticsShipmentStatus[] = [
      'awaiting_pickup',
      'rider_assigned',
      'pickup_in_progress',
      'at_destination_hub',
      'assigned_for_delivery',
      'out_for_delivery',
      'delivery_attempted',
      'delivery_failed',
      'rescheduled',
    ];
    if (!assignable.includes(from)) {
      throw new BadRequestException(
        `Cannot assign a rider while shipment is "${from}"`,
      );
    }

    let nextStatus: LogisticsShipmentStatus = from;
    if (from === 'awaiting_pickup') {
      nextStatus = 'rider_assigned';
    } else if (from === 'at_destination_hub' || from === 'rescheduled') {
      nextStatus = 'assigned_for_delivery';
    } else if (from === 'delivery_failed' || from === 'delivery_attempted') {
      nextStatus = 'assigned_for_delivery';
    }

    if (nextStatus !== from) {
      this.stateMachine.assertTransition(from, nextStatus);
    }

    const riderLabel = `${rider.firstName} ${rider.lastName}`.trim();

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.logisticsShipment.update({
        where: { id },
        data: {
          assignedRiderId: rider.id,
          status: nextStatus,
          currentLocation: input.location ?? existing.currentLocation,
        },
      });

      if (nextStatus !== from) {
        await tx.logisticsTrackingEvent.create({
          data: {
            tenantId,
            shipmentId: id,
            previousStatus: from,
            newStatus: nextStatus,
            location: input.location,
            notes: input.notes ?? `Assigned to ${riderLabel}`,
            actorMembershipId: membershipId,
            actorLabel: riderLabel,
          },
        });
      } else {
        await tx.logisticsTrackingEvent.create({
          data: {
            tenantId,
            shipmentId: id,
            previousStatus: from,
            newStatus: from,
            location: input.location,
            notes: input.notes ?? `Reassigned to ${riderLabel}`,
            actorMembershipId: membershipId,
            actorLabel: riderLabel,
          },
        });
      }

      await tx.logisticsRider.update({
        where: { id: rider.id },
        data: { status: 'busy' },
      });

      return tx.logisticsShipment.findFirstOrThrow({
        where: { id, tenantId },
        include: shipmentInclude,
      });
    });

    return this.toShipmentDto(updated, true);
  }

  async confirmPickup(
    tenantId: string,
    id: string,
    membershipId: string | undefined,
    input: LogisticsShipmentActionInput,
  ) {
    const existing = await this.requireShipment(tenantId, id);
    if (!existing.assignedRiderId) {
      throw new BadRequestException('Assign a rider before confirming pickup');
    }
    const from = existing.status as LogisticsShipmentStatus;
    const path: LogisticsShipmentStatus[] =
      from === 'rider_assigned'
        ? ['pickup_in_progress', 'picked_up']
        : from === 'pickup_in_progress'
          ? ['picked_up']
          : [];
    if (path.length === 0) {
      throw new BadRequestException(
        `Cannot confirm pickup while shipment is "${from}"`,
      );
    }
    return this.transitionThrough(
      tenantId,
      id,
      membershipId,
      from,
      path,
      input,
      'Parcel picked up',
    );
  }

  async markOutForDelivery(
    tenantId: string,
    id: string,
    membershipId: string | undefined,
    input: LogisticsShipmentActionInput,
  ) {
    const existing = await this.requireShipment(tenantId, id);
    if (!existing.assignedRiderId) {
      throw new BadRequestException(
        'Assign a rider before marking out for delivery',
      );
    }
    const from = existing.status as LogisticsShipmentStatus;
    const pathMap: Partial<
      Record<LogisticsShipmentStatus, LogisticsShipmentStatus[]>
    > = {
      assigned_for_delivery: ['out_for_delivery'],
      at_destination_hub: ['assigned_for_delivery', 'out_for_delivery'],
      picked_up: ['assigned_for_delivery', 'out_for_delivery'],
      in_transit: ['assigned_for_delivery', 'out_for_delivery'],
      at_origin_hub: [
        'in_transit',
        'assigned_for_delivery',
        'out_for_delivery',
      ],
      rescheduled: ['assigned_for_delivery', 'out_for_delivery'],
    };
    const path = pathMap[from];
    if (!path) {
      throw new BadRequestException(
        `Cannot mark out for delivery while shipment is "${from}"`,
      );
    }

    return this.transitionThrough(
      tenantId,
      id,
      membershipId,
      from,
      path,
      input,
      'Out for delivery',
    );
  }

  async confirmDelivery(
    tenantId: string,
    id: string,
    membershipId: string | undefined,
    input: LogisticsShipmentActionInput,
  ) {
    const existing = await this.requireShipment(tenantId, id);
    const from = existing.status as LogisticsShipmentStatus;
    if (from !== 'out_for_delivery' && from !== 'delivery_attempted') {
      throw new BadRequestException(
        'Shipment must be out for delivery before confirming delivery',
      );
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const attemptNumber = existing.deliveryAttemptCount + 1;
      await tx.logisticsDeliveryAttempt.create({
        data: {
          tenantId,
          shipmentId: id,
          riderId: existing.assignedRiderId,
          attemptNumber,
          outcome: 'delivered',
          notes: input.notes,
          location: input.location,
          latitude: input.latitude,
          longitude: input.longitude,
        },
      });

      this.stateMachine.assertTransition(from, 'delivered');
      const codAmount = Number(existing.codAmount);
      const shouldCollectCod =
        codAmount > 0 &&
        ['pending', 'assigned', 'partially_collected'].includes(
          existing.codStatus,
        );

      await tx.logisticsShipment.update({
        where: { id },
        data: {
          status: 'delivered',
          deliveryAttemptCount: attemptNumber,
          actualDeliveryAt: new Date(),
          currentLocation: input.location ?? existing.currentLocation,
          ...(shouldCollectCod
            ? {
                codStatus: 'collected',
                codCollectedAmount: codAmount,
                codCollectedAt: new Date(),
                codCollectedByRiderId: existing.assignedRiderId,
                codPaymentMethod: existing.codPaymentMethod ?? 'cash',
              }
            : {}),
        },
      });

      if (shouldCollectCod) {
        await tx.logisticsCodTransaction.create({
          data: {
            tenantId,
            shipmentId: id,
            riderId: existing.assignedRiderId,
            type: 'collection',
            status: 'completed',
            amount: codAmount,
            paymentMethod: existing.codPaymentMethod ?? 'cash',
            notes: input.notes ?? 'COD collected on delivery',
            createdByMembershipId: membershipId,
          },
        });
      }

      await tx.logisticsTrackingEvent.create({
        data: {
          tenantId,
          shipmentId: id,
          previousStatus: from,
          newStatus: 'delivered',
          location: input.location,
          notes: input.notes ?? 'Delivered',
          actorMembershipId: membershipId,
          latitude: input.latitude,
          longitude: input.longitude,
        },
      });

      if (existing.assignedRiderId) {
        await tx.logisticsRider.update({
          where: { id: existing.assignedRiderId },
          data: { status: 'available' },
        });

        const existingCommission = await tx.logisticsRiderCommission.findUnique(
          {
            where: { shipmentId: id },
          },
        );
        if (!existingCommission) {
          const settings = await this.ensureSettings(tenantId);
          const rateOrValue = Number(settings.defaultCommissionValue);
          const amount =
            settings.defaultCommissionType === 'percent_of_fee'
              ? Math.round(
                  ((Number(existing.deliveryFee) * rateOrValue) / 100) * 100,
                ) / 100
              : rateOrValue;
          await tx.logisticsRiderCommission.create({
            data: {
              tenantId,
              riderId: existing.assignedRiderId,
              shipmentId: id,
              amount,
              commissionType: settings.defaultCommissionType,
              rateOrValue,
              status: 'pending',
              notes: 'Auto-accrued on successful delivery',
            },
          });
        }
      }

      return tx.logisticsShipment.findFirstOrThrow({
        where: { id, tenantId },
        include: shipmentInclude,
      });
    });

    return this.toShipmentDto(updated, true);
  }

  async failDelivery(
    tenantId: string,
    id: string,
    membershipId: string | undefined,
    input: FailLogisticsDeliveryInput,
  ) {
    const existing = await this.requireShipment(tenantId, id);
    const from = existing.status as LogisticsShipmentStatus;
    if (
      ![
        'out_for_delivery',
        'delivery_attempted',
        'assigned_for_delivery',
      ].includes(from)
    ) {
      throw new BadRequestException(
        'Shipment must be in delivery to record a failed attempt',
      );
    }

    const settings = await this.ensureSettings(tenantId);
    const attemptNumber = existing.deliveryAttemptCount + 1;
    const nextStatus: LogisticsShipmentStatus =
      attemptNumber >= settings.maxDeliveryAttempts
        ? 'returned'
        : 'delivery_failed';

    if (from !== 'delivery_failed' && from !== 'returned') {
      if (from === 'out_for_delivery' || from === 'assigned_for_delivery') {
        this.stateMachine.assertTransition(from, 'delivery_failed');
      }
      if (nextStatus === 'returned') {
        this.stateMachine.assertTransition('delivery_failed', 'returned');
      }
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.logisticsDeliveryAttempt.create({
        data: {
          tenantId,
          shipmentId: id,
          riderId: existing.assignedRiderId,
          attemptNumber,
          outcome: nextStatus === 'returned' ? 'returned' : 'failed',
          failureReason: input.reason,
          notes: input.reasonNotes ?? input.notes,
          location: input.location,
          latitude: input.latitude,
          longitude: input.longitude,
        },
      });

      let current: LogisticsShipmentStatus = from;
      if (current !== 'delivery_failed' && current !== 'returned') {
        await tx.logisticsShipment.update({
          where: { id },
          data: {
            status: 'delivery_failed',
            deliveryAttemptCount: attemptNumber,
            failureReason: input.reason,
            currentLocation: input.location ?? existing.currentLocation,
          },
        });
        await tx.logisticsTrackingEvent.create({
          data: {
            tenantId,
            shipmentId: id,
            previousStatus: current,
            newStatus: 'delivery_failed',
            location: input.location,
            reason: input.reason,
            notes: input.reasonNotes ?? input.notes ?? 'Delivery failed',
            actorMembershipId: membershipId,
            latitude: input.latitude,
            longitude: input.longitude,
          },
        });
        current = 'delivery_failed';
      } else {
        await tx.logisticsShipment.update({
          where: { id },
          data: {
            deliveryAttemptCount: attemptNumber,
            failureReason: input.reason,
            currentLocation: input.location ?? existing.currentLocation,
          },
        });
      }

      if (nextStatus === 'returned' && current !== 'returned') {
        await tx.logisticsShipment.update({
          where: { id },
          data: { status: 'returned' },
        });
        await tx.logisticsTrackingEvent.create({
          data: {
            tenantId,
            shipmentId: id,
            previousStatus: current,
            newStatus: 'returned',
            location: input.location,
            reason: input.reason,
            notes: 'Auto-returned after max delivery attempts',
            actorMembershipId: membershipId,
          },
        });
      }

      return tx.logisticsShipment.findFirstOrThrow({
        where: { id, tenantId },
        include: shipmentInclude,
      });
    });

    return this.toShipmentDto(updated, true);
  }

  async initiateReturn(
    tenantId: string,
    id: string,
    membershipId: string | undefined,
    input: ReturnLogisticsShipmentInput,
  ) {
    const existing = await this.requireShipment(tenantId, id);
    const from = existing.status as LogisticsShipmentStatus;
    const allowed: LogisticsShipmentStatus[] = [
      'delivery_failed',
      'delivery_attempted',
      'damaged',
      'out_for_delivery',
    ];
    if (!allowed.includes(from)) {
      throw new BadRequestException(
        `Cannot return a shipment in status "${from}"`,
      );
    }

    return this.transitionThrough(
      tenantId,
      id,
      membershipId,
      from,
      from === 'out_for_delivery'
        ? ['delivery_failed', 'returned']
        : ['returned'],
      { ...input, notes: input.notes ?? input.reason },
      `Return to sender: ${input.reason}`,
      input.reason,
    );
  }

  private async transitionThrough(
    tenantId: string,
    id: string,
    membershipId: string | undefined,
    from: LogisticsShipmentStatus,
    path: LogisticsShipmentStatus[],
    input: LogisticsShipmentActionInput,
    defaultNote?: string,
    reason?: string,
  ) {
    const uniquePath = path.filter((status, index) => {
      if (index === 0) return status !== from;
      return status !== path[index - 1];
    });

    if (uniquePath.length === 0) {
      throw new BadRequestException('No status change required');
    }

    let current = from;
    for (const next of uniquePath) {
      this.stateMachine.assertTransition(current, next);
      current = next;
    }

    const existing = await this.requireShipment(tenantId, id);

    const updated = await this.prisma.$transaction(async (tx) => {
      let previous = from;
      for (const next of uniquePath) {
        await tx.logisticsShipment.update({
          where: { id },
          data: {
            status: next,
            currentLocation: input.location ?? existing.currentLocation,
            failureReason:
              next === 'delivery_failed' || next === 'returned'
                ? (reason ?? existing.failureReason)
                : existing.failureReason,
            actualDeliveryAt:
              next === 'delivered' ? new Date() : existing.actualDeliveryAt,
            pickupAt:
              next === 'picked_up' && !existing.pickupAt
                ? new Date()
                : existing.pickupAt,
          },
        });
        await tx.logisticsTrackingEvent.create({
          data: {
            tenantId,
            shipmentId: id,
            previousStatus: previous,
            newStatus: next,
            location: input.location,
            reason,
            notes:
              next === uniquePath[uniquePath.length - 1]
                ? (input.notes ?? defaultNote)
                : undefined,
            actorMembershipId: membershipId,
            latitude: input.latitude,
            longitude: input.longitude,
          },
        });
        previous = next;
      }

      return tx.logisticsShipment.findFirstOrThrow({
        where: { id, tenantId },
        include: shipmentInclude,
      });
    });

    return this.toShipmentDto(updated, true);
  }

  async getSettings(tenantId: string) {
    const settings = await this.ensureSettings(tenantId);
    return this.toSettingsDto(settings);
  }

  async updateSettings(tenantId: string, input: UpdateLogisticsSettingsInput) {
    await this.ensureSettings(tenantId);
    const updated = await this.prisma.logisticsSettings.update({
      where: { tenantId },
      data: {
        trackingPrefix: input.trackingPrefix
          ? input.trackingPrefix.toUpperCase()
          : undefined,
        currencyCode: input.currencyCode?.toUpperCase(),
        defaultCountry: input.defaultCountry?.toUpperCase(),
        allowCod: input.allowCod,
        requireWeight: input.requireWeight,
        requireDimensions: input.requireDimensions,
        allowInsurance: input.allowInsurance,
        maxDeliveryAttempts: input.maxDeliveryAttempts,
        requirePodSignature: input.requirePodSignature,
        requirePodPhoto: input.requirePodPhoto,
        requirePodOtp: input.requirePodOtp,
        defaultBaseFee: input.defaultBaseFee,
        pricePerKg: input.pricePerKg,
        pricePerKm: input.pricePerKm,
        expressSurcharge: input.expressSurcharge,
        sameDaySurcharge: input.sameDaySurcharge,
        insuranceRatePercent: input.insuranceRatePercent,
        defaultCommissionType: input.defaultCommissionType,
        defaultCommissionValue: input.defaultCommissionValue,
        mapProvider: input.mapProvider,
        enableLiveRiderTracking: input.enableLiveRiderTracking,
        defaultMapLat: input.defaultMapLat,
        defaultMapLng: input.defaultMapLng,
        defaultMapZoom: input.defaultMapZoom,
      },
    });
    return this.toSettingsDto(updated);
  }

  async getPublicTracking(trackingNumber: string) {
    const normalized = trackingNumber.trim().toUpperCase();
    const shipment = await this.prisma.logisticsShipment.findFirst({
      where: {
        trackingNumber: {
          equals: normalized,
          mode: 'insensitive',
        },
        status: { not: 'draft' },
      },
      include: {
        events: { orderBy: { createdAt: 'asc' } },
        tenant: { select: { name: true, branding: true } },
      },
    });

    if (!shipment) {
      throw new NotFoundException('Tracking number not found');
    }

    const branding =
      shipment.tenant.branding &&
      typeof shipment.tenant.branding === 'object' &&
      !Array.isArray(shipment.tenant.branding)
        ? (shipment.tenant.branding as Record<string, unknown>)
        : {};

    const origin = [
      shipment.senderCity,
      shipment.senderState,
      shipment.senderLandmark,
    ]
      .filter(Boolean)
      .join(', ');
    const destination = [
      shipment.recipientCity,
      shipment.recipientState,
      shipment.recipientLandmark,
    ]
      .filter(Boolean)
      .join(', ');

    return {
      trackingNumber: shipment.trackingNumber,
      status: shipment.status,
      statusLabel: getLogisticsStatusLabel(shipment.status),
      currentLocation: shipment.currentLocation,
      origin: origin || shipment.senderAddressLine1,
      destination: destination || shipment.recipientAddressLine1,
      originCoords:
        shipment.senderLat != null && shipment.senderLng != null
          ? {
              lat: Number(shipment.senderLat),
              lng: Number(shipment.senderLng),
            }
          : null,
      destinationCoords:
        shipment.recipientLat != null && shipment.recipientLng != null
          ? {
              lat: Number(shipment.recipientLat),
              lng: Number(shipment.recipientLng),
            }
          : null,
      expectedDeliveryAt: shipment.expectedDeliveryAt?.toISOString() ?? null,
      pickupAt: shipment.pickupAt?.toISOString() ?? null,
      actualDeliveryAt: shipment.actualDeliveryAt?.toISOString() ?? null,
      packageDescription: shipment.packageDescription,
      events: shipment.events.map((event) => ({
        status: event.newStatus,
        statusLabel: getLogisticsStatusLabel(event.newStatus),
        location: event.location,
        notes: event.notes,
        createdAt: event.createdAt.toISOString(),
      })),
      branding: {
        tenantName: shipment.tenant.name,
        logoUrl:
          typeof branding['logoUrl'] === 'string' ? branding['logoUrl'] : null,
        primaryColor:
          typeof branding['primaryColor'] === 'string'
            ? branding['primaryColor']
            : null,
        contactPhone:
          typeof branding['contactPhone'] === 'string'
            ? branding['contactPhone']
            : null,
        contactEmail:
          typeof branding['contactEmail'] === 'string'
            ? branding['contactEmail']
            : null,
      },
    };
  }

  private async requireShipment(tenantId: string, id: string) {
    const row = await this.prisma.logisticsShipment.findFirst({
      where: { id, tenantId },
    });
    if (!row) {
      throw new NotFoundException('Shipment not found');
    }
    return row;
  }

  async ensureSettingsPublic(tenantId: string) {
    return this.ensureSettings(tenantId);
  }

  private async ensureSettings(tenantId: string) {
    const existing = await this.prisma.logisticsSettings.findUnique({
      where: { tenantId },
    });
    if (existing) {
      return existing;
    }
    return this.prisma.logisticsSettings.create({
      data: { tenantId },
    });
  }

  private async nextTrackingNumber(
    tx: Prisma.TransactionClient,
    tenantId: string,
  ) {
    const settings =
      (await tx.logisticsSettings.findUnique({ where: { tenantId } })) ??
      (await tx.logisticsSettings.create({ data: { tenantId } }));

    const today = new Date();
    const dateKey = [
      today.getUTCFullYear(),
      String(today.getUTCMonth() + 1).padStart(2, '0'),
      String(today.getUTCDate()).padStart(2, '0'),
    ].join('');

    const nextSeq =
      settings.sequenceDate === dateKey ? settings.dailySequence + 1 : 1;

    await tx.logisticsSettings.update({
      where: { tenantId },
      data: {
        sequenceDate: dateKey,
        dailySequence: nextSeq,
      },
    });

    const prefix = (settings.trackingPrefix || 'LGS').toUpperCase();
    return `${prefix}-${dateKey}-${String(nextSeq).padStart(6, '0')}`;
  }

  private toSettingsDto(settings: {
    trackingPrefix: string;
    currencyCode: string;
    defaultCountry: string;
    allowCod: boolean;
    requireWeight: boolean;
    requireDimensions: boolean;
    allowInsurance: boolean;
    maxDeliveryAttempts: number;
    requirePodSignature: boolean;
    requirePodPhoto: boolean;
    requirePodOtp: boolean;
    defaultBaseFee: Prisma.Decimal;
    pricePerKg: Prisma.Decimal;
    pricePerKm: Prisma.Decimal;
    expressSurcharge: Prisma.Decimal;
    sameDaySurcharge: Prisma.Decimal;
    insuranceRatePercent: Prisma.Decimal;
    defaultCommissionType: string;
    defaultCommissionValue: Prisma.Decimal;
    mapProvider: string;
    enableLiveRiderTracking: boolean;
    defaultMapLat: Prisma.Decimal;
    defaultMapLng: Prisma.Decimal;
    defaultMapZoom: number;
  }) {
    return {
      trackingPrefix: settings.trackingPrefix,
      currencyCode: settings.currencyCode,
      defaultCountry: settings.defaultCountry,
      allowCod: settings.allowCod,
      requireWeight: settings.requireWeight,
      requireDimensions: settings.requireDimensions,
      allowInsurance: settings.allowInsurance,
      maxDeliveryAttempts: settings.maxDeliveryAttempts,
      requirePodSignature: settings.requirePodSignature,
      requirePodPhoto: settings.requirePodPhoto,
      requirePodOtp: settings.requirePodOtp,
      defaultBaseFee: Number(settings.defaultBaseFee),
      pricePerKg: Number(settings.pricePerKg),
      pricePerKm: Number(settings.pricePerKm),
      expressSurcharge: Number(settings.expressSurcharge),
      sameDaySurcharge: Number(settings.sameDaySurcharge),
      insuranceRatePercent: Number(settings.insuranceRatePercent),
      defaultCommissionType: settings.defaultCommissionType,
      defaultCommissionValue: Number(settings.defaultCommissionValue),
      mapProvider: settings.mapProvider,
      enableLiveRiderTracking: settings.enableLiveRiderTracking,
      defaultMapLat: Number(settings.defaultMapLat),
      defaultMapLng: Number(settings.defaultMapLng),
      defaultMapZoom: settings.defaultMapZoom,
    };
  }

  toShipmentDtoPublic(
    row: ShipmentListRow | ShipmentRow,
    includeEvents = false,
  ) {
    return this.toShipmentDto(row, includeEvents);
  }

  private toShipmentDto(
    row: ShipmentListRow | ShipmentRow,
    includeEvents = false,
  ) {
    const events =
      includeEvents && 'events' in row
        ? row.events.map((event) => ({
            id: event.id,
            previousStatus: event.previousStatus,
            newStatus: event.newStatus,
            location: event.location,
            reason: event.reason,
            notes: event.notes,
            actorLabel: event.actorLabel,
            latitude: decimalToNumber(event.latitude),
            longitude: decimalToNumber(event.longitude),
            createdAt: event.createdAt.toISOString(),
          }))
        : undefined;

    return {
      id: row.id,
      trackingNumber: row.trackingNumber,
      shipmentReference: row.shipmentReference,
      orderReference: row.orderReference,
      status: row.status,
      priority: row.priority,
      packageType: row.packageType,
      packageDescription: row.packageDescription,
      quantity: row.quantity,
      weightKg: decimalToNumber(row.weightKg),
      lengthCm: decimalToNumber(row.lengthCm),
      widthCm: decimalToNumber(row.widthCm),
      heightCm: decimalToNumber(row.heightCm),
      declaredValue: decimalToNumber(row.declaredValue),
      deliveryFee: decimalToNumberRequired(row.deliveryFee),
      insuranceFee: decimalToNumberRequired(row.insuranceFee),
      codAmount: decimalToNumberRequired(row.codAmount),
      paymentStatus: row.paymentStatus,
      codStatus: row.codStatus,
      codCollectedAmount: decimalToNumberRequired(row.codCollectedAmount),
      codCollectedAt: row.codCollectedAt?.toISOString() ?? null,
      codCollectedByRiderId: row.codCollectedByRiderId ?? null,
      codPaymentMethod: row.codPaymentMethod ?? null,
      codSettledAt: row.codSettledAt?.toISOString() ?? null,
      currencyCode: row.currencyCode,
      currentLocation: row.currentLocation,
      assignedRiderId: row.assignedRiderId ?? null,
      assignedRider: row.assignedRider
        ? this.riders.toSummary(row.assignedRider)
        : null,
      currentHubId: row.currentHubId ?? null,
      currentHub: row.currentHub
        ? {
            id: row.currentHub.id,
            name: row.currentHub.name,
            code: row.currentHub.code,
            status: row.currentHub.status,
            city: row.currentHub.city,
            state: row.currentHub.state,
          }
        : null,
      destinationZoneId: row.destinationZoneId ?? null,
      destinationZone: row.destinationZone
        ? {
            id: row.destinationZone.id,
            name: row.destinationZone.name,
            code: row.destinationZone.code,
            isActive: row.destinationZone.isActive,
            baseDeliveryFee: Number(row.destinationZone.baseDeliveryFee),
          }
        : null,
      deliveryAttemptCount: row.deliveryAttemptCount ?? 0,
      sender: {
        name: row.senderName,
        phone: row.senderPhone,
        email: row.senderEmail,
        addressLine1: row.senderAddressLine1,
        addressLine2: row.senderAddressLine2,
        landmark: row.senderLandmark,
        city: row.senderCity,
        state: row.senderState,
        lga: row.senderLga,
        country: row.senderCountry,
        lat: decimalToNumber(row.senderLat),
        lng: decimalToNumber(row.senderLng),
      },
      recipient: {
        name: row.recipientName,
        phone: row.recipientPhone,
        email: row.recipientEmail,
        addressLine1: row.recipientAddressLine1,
        addressLine2: row.recipientAddressLine2,
        landmark: row.recipientLandmark,
        city: row.recipientCity,
        state: row.recipientState,
        lga: row.recipientLga,
        country: row.recipientCountry,
        lat: decimalToNumber(row.recipientLat),
        lng: decimalToNumber(row.recipientLng),
      },
      pickupAt: row.pickupAt?.toISOString() ?? null,
      expectedDeliveryAt: row.expectedDeliveryAt?.toISOString() ?? null,
      actualDeliveryAt: row.actualDeliveryAt?.toISOString() ?? null,
      notes: row.notes,
      specialInstructions: row.specialInstructions,
      failureReason: row.failureReason,
      items: row.items.map((item) => ({
        id: item.id,
        description: item.description,
        quantity: item.quantity,
        weightKg: decimalToNumber(item.weightKg),
        declaredValue: decimalToNumber(item.declaredValue),
      })),
      ...(events ? { events } : {}),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }
}
