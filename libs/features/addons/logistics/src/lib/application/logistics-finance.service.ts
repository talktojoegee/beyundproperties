import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, PrismaService } from '@saas/database';
import type {
  CollectLogisticsCodInput,
  CreateLogisticsPricingRuleInput,
  ListLogisticsCodInput,
  ListLogisticsCommissionsInput,
  ListLogisticsPricingRulesInput,
  QuoteLogisticsPricingInput,
  RemitLogisticsCodInput,
  SettleLogisticsCodInput,
  UpdateLogisticsCommissionInput,
  UpdateLogisticsPricingRuleInput,
} from '@saas/validation';
import { haversineDistanceKm } from '../domain/map-providers';
import { LogisticsRiderService } from './logistics-rider.service';
import { LogisticsService } from './logistics.service';

@Injectable()
export class LogisticsFinanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly riders: LogisticsRiderService,
    private readonly logistics: LogisticsService,
  ) {}

  // ── Pricing rules ─────────────────────────────────────────────────────────

  async listPricingRules(
    tenantId: string,
    query: ListLogisticsPricingRulesInput,
  ) {
    const where: Prisma.LogisticsPricingRuleWhereInput = {
      tenantId,
      ...(query.isActive === undefined ? {} : { isActive: query.isActive }),
      ...(query.search
        ? { name: { contains: query.search, mode: 'insensitive' } }
        : {}),
    };
    const skip = (query.page - 1) * query.limit;
    const [total, rows] = await Promise.all([
      this.prisma.logisticsPricingRule.count({ where }),
      this.prisma.logisticsPricingRule.findMany({
        where,
        include: { originZone: true, destinationZone: true },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        skip,
        take: query.limit,
      }),
    ]);
    return {
      data: rows.map((row) => this.toPricingRuleDto(row)),
      meta: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  }

  async createPricingRule(
    tenantId: string,
    input: CreateLogisticsPricingRuleInput,
  ) {
    const created = await this.prisma.logisticsPricingRule.create({
      data: {
        tenantId,
        name: input.name,
        originZoneId: input.originZoneId,
        destinationZoneId: input.destinationZoneId,
        packageType: input.packageType,
        priority: input.priority,
        minWeightKg: input.minWeightKg,
        maxWeightKg: input.maxWeightKg,
        basePrice: input.basePrice,
        pricePerKg: input.pricePerKg,
        pricePerKm: input.pricePerKm,
        expressSurcharge: input.expressSurcharge,
        sameDaySurcharge: input.sameDaySurcharge,
        sortOrder: input.sortOrder,
        isActive: input.isActive,
      },
      include: { originZone: true, destinationZone: true },
    });
    return this.toPricingRuleDto(created);
  }

  async updatePricingRule(
    tenantId: string,
    id: string,
    input: UpdateLogisticsPricingRuleInput,
  ) {
    await this.requirePricingRule(tenantId, id);
    const updated = await this.prisma.logisticsPricingRule.update({
      where: { id },
      data: {
        name: input.name,
        originZoneId: input.originZoneId,
        destinationZoneId: input.destinationZoneId,
        packageType: input.packageType,
        priority: input.priority,
        minWeightKg: input.minWeightKg,
        maxWeightKg: input.maxWeightKg,
        basePrice: input.basePrice,
        pricePerKg: input.pricePerKg,
        pricePerKm: input.pricePerKm,
        expressSurcharge: input.expressSurcharge,
        sameDaySurcharge: input.sameDaySurcharge,
        sortOrder: input.sortOrder,
        isActive: input.isActive,
      },
      include: { originZone: true, destinationZone: true },
    });
    return this.toPricingRuleDto(updated);
  }

  async quote(tenantId: string, input: QuoteLogisticsPricingInput) {
    const settings = await this.logistics.ensureSettingsPublic(tenantId);
    const weight = input.weightKg ?? 0;
    let distance = input.distanceKm ?? 0;
    if (
      distance <= 0 &&
      input.originLat != null &&
      input.originLng != null &&
      input.destinationLat != null &&
      input.destinationLng != null
    ) {
      distance =
        Math.round(
          haversineDistanceKm(
            { lat: input.originLat, lng: input.originLng },
            { lat: input.destinationLat, lng: input.destinationLng },
          ) * 100,
        ) / 100;
    }

    const rules = await this.prisma.logisticsPricingRule.findMany({
      where: { tenantId, isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });

    const matched =
      rules.find((rule) => {
        if (
          input.destinationZoneId &&
          rule.destinationZoneId &&
          rule.destinationZoneId !== input.destinationZoneId
        ) {
          return false;
        }
        if (
          input.originZoneId &&
          rule.originZoneId &&
          rule.originZoneId !== input.originZoneId
        ) {
          return false;
        }
        if (rule.packageType && rule.packageType !== input.packageType) {
          return false;
        }
        if (rule.priority && rule.priority !== input.priority) {
          return false;
        }
        const minW = rule.minWeightKg == null ? null : Number(rule.minWeightKg);
        const maxW = rule.maxWeightKg == null ? null : Number(rule.maxWeightKg);
        if (minW != null && weight < minW) return false;
        if (maxW != null && weight > maxW) return false;
        return true;
      }) ?? null;

    let zoneAdditional = 0;
    if (input.destinationZoneId) {
      const zone = await this.prisma.logisticsZone.findFirst({
        where: { id: input.destinationZoneId, tenantId },
      });
      if (zone) {
        zoneAdditional =
          Number(zone.baseDeliveryFee) + Number(zone.additionalFee);
      }
    }

    const baseFee = matched
      ? Number(matched.basePrice)
      : Number(settings.defaultBaseFee);
    const pricePerKg = matched
      ? Number(matched.pricePerKg)
      : Number(settings.pricePerKg);
    const pricePerKm = matched
      ? Number(matched.pricePerKm)
      : Number(settings.pricePerKm);
    const weightFee = weight * pricePerKg;
    const distanceFee = distance * pricePerKm;
    let prioritySurcharge = 0;
    if (input.priority === 'express') {
      prioritySurcharge = matched
        ? Number(matched.expressSurcharge)
        : Number(settings.expressSurcharge);
    } else if (input.priority === 'same_day') {
      prioritySurcharge = matched
        ? Number(matched.sameDaySurcharge)
        : Number(settings.sameDaySurcharge);
    }

    const deliveryFee = roundMoney(
      baseFee +
        (matched ? 0 : zoneAdditional) +
        weightFee +
        distanceFee +
        prioritySurcharge,
    );

    const insuranceFee =
      input.includeInsurance && settings.allowInsurance && input.declaredValue
        ? roundMoney(
            (input.declaredValue * Number(settings.insuranceRatePercent)) / 100,
          )
        : 0;

    return {
      currencyCode: settings.currencyCode,
      deliveryFee,
      insuranceFee,
      totalFee: roundMoney(deliveryFee + insuranceFee),
      breakdown: {
        base: baseFee,
        weight: roundMoney(weightFee),
        distance: roundMoney(distanceFee),
        prioritySurcharge: roundMoney(prioritySurcharge),
        zoneAdditional: matched ? 0 : roundMoney(zoneAdditional),
        insurance: insuranceFee,
      },
      matchedRuleId: matched?.id ?? null,
      matchedRuleName: matched?.name ?? null,
    };
  }

  // ── COD ───────────────────────────────────────────────────────────────────

  async getCodOverview(
    tenantId: string,
    query: {
      dateFrom?: string;
      dateTo?: string;
      riderId?: string;
    } = {},
  ) {
    const scope: Prisma.LogisticsShipmentWhereInput = {
      tenantId,
      ...(query.riderId
        ? {
            OR: [
              { assignedRiderId: query.riderId },
              { codCollectedByRiderId: query.riderId },
            ],
          }
        : {}),
      ...(query.dateFrom || query.dateTo
        ? {
            createdAt: {
              ...(query.dateFrom ? { gte: new Date(query.dateFrom) } : {}),
              ...(query.dateTo ? { lte: new Date(query.dateTo) } : {}),
            },
          }
        : {}),
    };

    const [pending, collected, settled, outstandingHeld] = await Promise.all([
      this.prisma.logisticsShipment.aggregate({
        where: {
          ...scope,
          codStatus: { in: ['pending', 'assigned'] },
          codAmount: { gt: 0 },
        },
        _sum: { codAmount: true },
        _count: true,
      }),
      this.prisma.logisticsShipment.aggregate({
        where: {
          ...scope,
          codStatus: { in: ['collected', 'partially_collected'] },
        },
        _sum: { codCollectedAmount: true },
        _count: true,
      }),
      this.prisma.logisticsShipment.aggregate({
        where: { ...scope, codStatus: 'settled' },
        _sum: { codCollectedAmount: true },
        _count: true,
      }),
      this.computeOutstandingHeld(tenantId, {
        dateFrom: query.dateFrom,
        dateTo: query.dateTo,
        riderId: query.riderId,
      }),
    ]);

    return {
      pendingAmount: Number(pending._sum.codAmount ?? 0),
      collectedAmount: Number(collected._sum.codCollectedAmount ?? 0),
      settledAmount: Number(settled._sum.codCollectedAmount ?? 0),
      /** Cash still with riders (open collected COD minus remittances). Settled COD is excluded. */
      outstandingHeld,
      pendingCount: pending._count,
      collectedCount: collected._count,
      settledCount: settled._count,
    };
  }

  async listCodShipments(tenantId: string, query: ListLogisticsCodInput) {
    const and: Prisma.LogisticsShipmentWhereInput[] = [];
    if (query.riderId) {
      and.push({
        OR: [
          { assignedRiderId: query.riderId },
          { codCollectedByRiderId: query.riderId },
        ],
      });
    }
    if (query.search) {
      and.push({
        OR: [
          {
            trackingNumber: {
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
        ],
      });
    }
    if (query.dateFrom || query.dateTo) {
      and.push({
        createdAt: {
          ...(query.dateFrom ? { gte: new Date(query.dateFrom) } : {}),
          ...(query.dateTo ? { lte: new Date(query.dateTo) } : {}),
        },
      });
    }

    const where: Prisma.LogisticsShipmentWhereInput = {
      tenantId,
      codAmount: { gt: 0 },
      ...(query.codStatus ? { codStatus: query.codStatus } : {}),
      ...(and.length ? { AND: and } : {}),
    };
    const skip = (query.page - 1) * query.limit;
    const [total, rows] = await Promise.all([
      this.prisma.logisticsShipment.count({ where }),
      this.prisma.logisticsShipment.findMany({
        where,
        include: { assignedRider: true },
        orderBy: { updatedAt: 'desc' },
        skip,
        take: query.limit,
      }),
    ]);
    return {
      data: rows.map((row) => ({
        id: row.id,
        trackingNumber: row.trackingNumber,
        status: row.status,
        recipientName: row.recipientName,
        codAmount: Number(row.codAmount),
        codCollectedAmount: Number(row.codCollectedAmount),
        codStatus: row.codStatus,
        codPaymentMethod: row.codPaymentMethod,
        assignedRider: row.assignedRider
          ? this.riders.toSummary(row.assignedRider)
          : null,
        codCollectedAt: row.codCollectedAt?.toISOString() ?? null,
        codSettledAt: row.codSettledAt?.toISOString() ?? null,
      })),
      meta: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  }

  async collectCod(
    tenantId: string,
    shipmentId: string,
    membershipId: string | undefined,
    input: CollectLogisticsCodInput,
  ) {
    const shipment = await this.requireCodShipment(tenantId, shipmentId);
    if (
      ['settled', 'refunded', 'not_applicable', 'failed'].includes(
        shipment.codStatus,
      )
    ) {
      throw new BadRequestException(
        `Cannot collect COD in status "${shipment.codStatus}"`,
      );
    }
    const settings = await this.logistics.ensureSettingsPublic(tenantId);
    if (!settings.allowCod) {
      throw new BadRequestException('COD is disabled for this tenant');
    }

    const riderId = input.riderId ?? shipment.assignedRiderId ?? undefined;
    if (riderId) {
      await this.riders.requireRider(tenantId, riderId);
    }

    const nextCollected = Number(shipment.codCollectedAmount) + input.amount;
    if (nextCollected - Number(shipment.codAmount) > 0.009) {
      throw new BadRequestException('Collected amount exceeds COD amount');
    }
    const nextStatus =
      nextCollected + 0.009 >= Number(shipment.codAmount)
        ? 'collected'
        : 'partially_collected';

    await this.prisma.$transaction(async (tx) => {
      await tx.logisticsShipment.update({
        where: { id: shipmentId },
        data: {
          codCollectedAmount: nextCollected,
          codStatus: nextStatus,
          codCollectedAt: new Date(),
          codCollectedByRiderId: riderId ?? null,
          codPaymentMethod: input.paymentMethod,
        },
      });
      await tx.logisticsCodTransaction.create({
        data: {
          tenantId,
          shipmentId,
          riderId: riderId ?? null,
          type: 'collection',
          status: 'completed',
          amount: input.amount,
          paymentMethod: input.paymentMethod,
          notes: input.notes,
          createdByMembershipId: membershipId,
        },
      });
    });

    return this.logistics.getShipment(tenantId, shipmentId);
  }

  async remitCod(
    tenantId: string,
    shipmentId: string,
    membershipId: string | undefined,
    input: RemitLogisticsCodInput,
  ) {
    const shipment = await this.requireCodShipment(tenantId, shipmentId);
    if (!['collected', 'partially_collected'].includes(shipment.codStatus)) {
      throw new BadRequestException('Only collected COD can be remitted');
    }
    const collected = Number(shipment.codCollectedAmount);
    const remitted = await this.sumTxn(tenantId, shipmentId, 'remittance');
    if (remitted + input.amount - collected > 0.009) {
      throw new BadRequestException('Remittance exceeds collected COD balance');
    }

    await this.prisma.logisticsCodTransaction.create({
      data: {
        tenantId,
        shipmentId,
        riderId: shipment.codCollectedByRiderId ?? shipment.assignedRiderId,
        type: 'remittance',
        status: 'completed',
        amount: input.amount,
        paymentMethod: input.paymentMethod,
        notes: input.notes,
        createdByMembershipId: membershipId,
      },
    });

    return this.logistics.getShipment(tenantId, shipmentId);
  }

  async settleCod(
    tenantId: string,
    shipmentId: string,
    membershipId: string | undefined,
    input: SettleLogisticsCodInput,
  ) {
    const shipment = await this.requireCodShipment(tenantId, shipmentId);
    if (!['collected', 'partially_collected'].includes(shipment.codStatus)) {
      throw new BadRequestException('Only collected COD can be settled');
    }

    const collected = Number(shipment.codCollectedAmount);
    const alreadyRemitted = await this.sumTxn(
      tenantId,
      shipmentId,
      'remittance',
    );
    const unremitted = Math.max(0, collected - alreadyRemitted);

    await this.prisma.$transaction(async (tx) => {
      // Settling means cash is in the office — auto-remit any remaining float.
      if (unremitted > 0.009) {
        await tx.logisticsCodTransaction.create({
          data: {
            tenantId,
            shipmentId,
            riderId: shipment.codCollectedByRiderId ?? shipment.assignedRiderId,
            type: 'remittance',
            status: 'completed',
            amount: unremitted,
            paymentMethod: 'cash',
            notes: input.notes ?? 'Auto-remitted on settle',
            createdByMembershipId: membershipId,
          },
        });
      }
      await tx.logisticsShipment.update({
        where: { id: shipmentId },
        data: {
          codStatus: 'settled',
          codSettledAt: new Date(),
        },
      });
      await tx.logisticsCodTransaction.create({
        data: {
          tenantId,
          shipmentId,
          riderId: shipment.codCollectedByRiderId ?? shipment.assignedRiderId,
          type: 'settlement',
          status: 'completed',
          amount: collected,
          notes: input.notes ?? 'COD settled',
          createdByMembershipId: membershipId,
        },
      });
    });

    return this.logistics.getShipment(tenantId, shipmentId);
  }

  // ── Commissions ───────────────────────────────────────────────────────────

  async listCommissions(
    tenantId: string,
    query: ListLogisticsCommissionsInput,
  ) {
    const where: Prisma.LogisticsRiderCommissionWhereInput = {
      tenantId,
      ...(query.riderId ? { riderId: query.riderId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.dateFrom || query.dateTo
        ? {
            earnedAt: {
              ...(query.dateFrom ? { gte: new Date(query.dateFrom) } : {}),
              ...(query.dateTo ? { lte: new Date(query.dateTo) } : {}),
            },
          }
        : {}),
      ...(query.search
        ? {
            shipment: {
              trackingNumber: {
                contains: query.search,
                mode: 'insensitive',
              },
            },
          }
        : {}),
    };
    const skip = (query.page - 1) * query.limit;
    const [total, rows] = await Promise.all([
      this.prisma.logisticsRiderCommission.count({ where }),
      this.prisma.logisticsRiderCommission.findMany({
        where,
        include: { rider: true, shipment: true },
        orderBy: { earnedAt: 'desc' },
        skip,
        take: query.limit,
      }),
    ]);
    return {
      data: rows.map((row) => this.toCommissionDto(row)),
      meta: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  }

  async updateCommission(
    tenantId: string,
    id: string,
    input: UpdateLogisticsCommissionInput,
  ) {
    const existing = await this.prisma.logisticsRiderCommission.findFirst({
      where: { id, tenantId },
    });
    if (!existing) {
      throw new NotFoundException('Commission not found');
    }
    const updated = await this.prisma.logisticsRiderCommission.update({
      where: { id },
      data: {
        status: input.status,
        notes: input.notes,
        paidAt: input.status === 'paid' ? new Date() : existing.paidAt,
      },
      include: { rider: true, shipment: true },
    });
    return this.toCommissionDto(updated);
  }

  async accrueCommissionForDelivery(
    tenantId: string,
    shipmentId: string,
    riderId: string,
    deliveryFee: number,
    tx?: Prisma.TransactionClient,
  ) {
    const db = tx ?? this.prisma;
    const existing = await db.logisticsRiderCommission.findUnique({
      where: { shipmentId },
    });
    if (existing) return existing;

    const settings = await this.logistics.ensureSettingsPublic(tenantId);
    const type = settings.defaultCommissionType;
    const rateOrValue = Number(settings.defaultCommissionValue);
    const amount =
      type === 'percent_of_fee'
        ? roundMoney((deliveryFee * rateOrValue) / 100)
        : roundMoney(rateOrValue);

    return db.logisticsRiderCommission.create({
      data: {
        tenantId,
        riderId,
        shipmentId,
        amount,
        commissionType: type,
        rateOrValue,
        status: 'pending',
        notes: 'Auto-accrued on successful delivery',
      },
    });
  }

  private async sumTxn(
    tenantId: string,
    shipmentId: string,
    type: 'collection' | 'remittance' | 'settlement' | 'adjustment',
  ) {
    const agg = await this.prisma.logisticsCodTransaction.aggregate({
      where: { tenantId, shipmentId, type, status: 'completed' },
      _sum: { amount: true },
    });
    return Number(agg._sum.amount ?? 0);
  }

  /**
   * Cash still physically held by riders: open collected COD minus remittances.
   * Settled consignments are excluded (cash is already at the office / closed).
   */
  async computeOutstandingHeld(
    tenantId: string,
    filters: {
      dateFrom?: string;
      dateTo?: string;
      riderId?: string;
    } = {},
  ) {
    const open = await this.prisma.logisticsShipment.findMany({
      where: {
        tenantId,
        codStatus: { in: ['collected', 'partially_collected'] },
        codCollectedAmount: { gt: 0 },
        ...(filters.riderId
          ? {
              OR: [
                { assignedRiderId: filters.riderId },
                { codCollectedByRiderId: filters.riderId },
              ],
            }
          : {}),
        ...(filters.dateFrom || filters.dateTo
          ? {
              createdAt: {
                ...(filters.dateFrom
                  ? { gte: new Date(filters.dateFrom) }
                  : {}),
                ...(filters.dateTo ? { lte: new Date(filters.dateTo) } : {}),
              },
            }
          : {}),
      },
      select: { id: true, codCollectedAmount: true },
    });
    if (!open.length) return 0;

    const remitted = await this.prisma.logisticsCodTransaction.groupBy({
      by: ['shipmentId'],
      where: {
        tenantId,
        type: 'remittance',
        status: 'completed',
        shipmentId: { in: open.map((row) => row.id) },
      },
      _sum: { amount: true },
    });
    const remittedByShipment = new Map(
      remitted.map((row) => [row.shipmentId, Number(row._sum.amount ?? 0)]),
    );

    return open.reduce((total, row) => {
      const collected = Number(row.codCollectedAmount);
      const paidIn = remittedByShipment.get(row.id) ?? 0;
      return total + Math.max(0, collected - paidIn);
    }, 0);
  }

  private async requirePricingRule(tenantId: string, id: string) {
    const row = await this.prisma.logisticsPricingRule.findFirst({
      where: { id, tenantId },
    });
    if (!row) throw new NotFoundException('Pricing rule not found');
    return row;
  }

  private async requireCodShipment(tenantId: string, id: string) {
    const row = await this.prisma.logisticsShipment.findFirst({
      where: { id, tenantId },
    });
    if (!row) throw new NotFoundException('Shipment not found');
    if (Number(row.codAmount) <= 0) {
      throw new BadRequestException('Shipment has no COD amount');
    }
    return row;
  }

  private toPricingRuleDto(row: {
    id: string;
    name: string;
    originZoneId: string | null;
    destinationZoneId: string | null;
    packageType: string | null;
    priority: string | null;
    minWeightKg: Prisma.Decimal | null;
    maxWeightKg: Prisma.Decimal | null;
    basePrice: Prisma.Decimal;
    pricePerKg: Prisma.Decimal;
    pricePerKm: Prisma.Decimal;
    expressSurcharge: Prisma.Decimal;
    sameDaySurcharge: Prisma.Decimal;
    sortOrder: number;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
    originZone: {
      id: string;
      name: string;
      code: string;
      isActive: boolean;
      baseDeliveryFee: Prisma.Decimal;
    } | null;
    destinationZone: {
      id: string;
      name: string;
      code: string;
      isActive: boolean;
      baseDeliveryFee: Prisma.Decimal;
    } | null;
  }) {
    return {
      id: row.id,
      name: row.name,
      originZoneId: row.originZoneId,
      destinationZoneId: row.destinationZoneId,
      originZone: row.originZone
        ? {
            id: row.originZone.id,
            name: row.originZone.name,
            code: row.originZone.code,
            isActive: row.originZone.isActive,
            baseDeliveryFee: Number(row.originZone.baseDeliveryFee),
          }
        : null,
      destinationZone: row.destinationZone
        ? {
            id: row.destinationZone.id,
            name: row.destinationZone.name,
            code: row.destinationZone.code,
            isActive: row.destinationZone.isActive,
            baseDeliveryFee: Number(row.destinationZone.baseDeliveryFee),
          }
        : null,
      packageType: row.packageType,
      priority: row.priority,
      minWeightKg: row.minWeightKg == null ? null : Number(row.minWeightKg),
      maxWeightKg: row.maxWeightKg == null ? null : Number(row.maxWeightKg),
      basePrice: Number(row.basePrice),
      pricePerKg: Number(row.pricePerKg),
      pricePerKm: Number(row.pricePerKm),
      expressSurcharge: Number(row.expressSurcharge),
      sameDaySurcharge: Number(row.sameDaySurcharge),
      sortOrder: row.sortOrder,
      isActive: row.isActive,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private toCommissionDto(row: {
    id: string;
    riderId: string;
    shipmentId: string;
    amount: Prisma.Decimal;
    commissionType: string;
    rateOrValue: Prisma.Decimal;
    status: string;
    notes: string | null;
    earnedAt: Date;
    paidAt: Date | null;
    rider: {
      id: string;
      firstName: string;
      lastName: string;
      phone: string;
      status: string;
      vehicleType: string;
    };
    shipment: { trackingNumber: string };
  }) {
    return {
      id: row.id,
      riderId: row.riderId,
      rider: this.riders.toSummary(row.rider),
      shipmentId: row.shipmentId,
      trackingNumber: row.shipment.trackingNumber,
      amount: Number(row.amount),
      commissionType: row.commissionType,
      rateOrValue: Number(row.rateOrValue),
      status: row.status,
      notes: row.notes,
      earnedAt: row.earnedAt.toISOString(),
      paidAt: row.paidAt?.toISOString() ?? null,
    };
  }
}

function roundMoney(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
