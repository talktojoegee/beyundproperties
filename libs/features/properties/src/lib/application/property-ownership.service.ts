import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, PrismaService } from '@saas/database';
import { PaginatedResult } from '@saas/domain-property';
import {
  AllocatePropertyOwnerInput,
  AllocatePropertyContactsInput,
  TransferPropertyOwnershipInput,
  UpdatePropertyAllocationInput,
} from '@saas/validation';
import {
  PropertyOwnershipDocumentService,
  UploadedOwnershipDocumentFile,
} from './property-ownership-document.service';
import { PropertyOwnershipAuditService } from './property-ownership-audit.service';

export interface OwnershipActionContext {
  actorUserId?: string;
  requestId?: string;
}

export interface OwnershipRecordSummary {
  propertyId: string;
  propertyName: string;
  propertyCode: string | null;
  ownerId: string;
  ownerName: string;
  ownerEmail: string | null;
  ownershipPct: string;
  allocatedAt: string;
  updatedAt: string;
  eventId?: string;
}

export interface OwnershipEventSummary {
  id: string;
  propertyId: string;
  propertyName: string;
  ownerId: string;
  ownerName: string;
  fromOwnerId: string | null;
  fromOwnerName: string | null;
  eventType: 'allocated' | 'updated' | 'transferred' | 'removed';
  ownershipPct: string;
  previousPct: string | null;
  notes: string | null;
  createdAt: string;
}

export interface CoOwnershipSummary {
  propertyId: string;
  propertyName: string;
  propertyCode: string | null;
  ownerCount: number;
  totalOwnershipPct: string;
  owners: Array<{
    ownerId: string;
    ownerName: string;
    ownershipPct: string;
  }>;
}

export interface OwnershipOverviewSummary {
  ownerCount: number;
  activeRecords: number;
  coOwnedProperties: number;
  recentTransfers: number;
  pendingRequests: number;
  requestsByStatus: Array<{ status: string; count: number }>;
  requestsByType: Array<{ type: string; count: number }>;
  auditActivityTrend: Array<{ date: string; label: string; count: number }>;
}

@Injectable()
export class PropertyOwnershipService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly documents: PropertyOwnershipDocumentService,
    private readonly audit: PropertyOwnershipAuditService,
  ) {}

  async getOverview(tenantId: string): Promise<OwnershipOverviewSummary> {
    const trendStart = new Date();
    trendStart.setDate(trendStart.getDate() - 13);
    trendStart.setHours(0, 0, 0, 0);

    const [
      ownerCount,
      activeRecords,
      coOwnedGroups,
      recentTransfers,
      pendingRequests,
      requestsByStatus,
      requestsByType,
      auditRows,
    ] = await Promise.all([
      this.prisma.owner.count({
        where: { tenantId, deletedAt: null, properties: { some: {} } },
      }),
      this.prisma.propertyOwner.count({
        where: { property: { tenantId, deletedAt: null } },
      }),
      this.prisma.propertyOwner.groupBy({
        by: ['propertyId'],
        where: { property: { tenantId, deletedAt: null } },
        _count: { ownerId: true },
        having: { ownerId: { _count: { gt: 1 } } },
      }),
      this.prisma.propertyOwnershipEvent.count({
        where: {
          tenantId,
          eventType: 'transferred',
          createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
        },
      }),
      this.prisma.propertyOwnershipRequest.count({
        where: { tenantId, status: 'pending' },
      }),
      this.prisma.propertyOwnershipRequest.groupBy({
        by: ['status'],
        where: { tenantId },
        _count: { _all: true },
      }),
      this.prisma.propertyOwnershipRequest.groupBy({
        by: ['requestType'],
        where: { tenantId },
        _count: { _all: true },
      }),
      this.prisma.propertyOwnershipAuditLog.findMany({
        where: { tenantId, createdAt: { gte: trendStart } },
        select: { createdAt: true },
        orderBy: { createdAt: 'asc' },
      }),
    ]);

    const auditByDate = new Map<string, number>();
    for (let offset = 0; offset < 14; offset += 1) {
      const day = new Date(trendStart);
      day.setDate(trendStart.getDate() + offset);
      auditByDate.set(day.toISOString().slice(0, 10), 0);
    }
    for (const row of auditRows) {
      const key = row.createdAt.toISOString().slice(0, 10);
      auditByDate.set(key, (auditByDate.get(key) ?? 0) + 1);
    }

    return {
      ownerCount,
      activeRecords,
      coOwnedProperties: coOwnedGroups.length,
      recentTransfers,
      pendingRequests,
      requestsByStatus: requestsByStatus.map((row) => ({
        status: row.status,
        count: row._count._all,
      })),
      requestsByType: requestsByType.map((row) => ({
        type: row.requestType,
        count: row._count._all,
      })),
      auditActivityTrend: [...auditByDate.entries()].map(([date, count]) => ({
        date,
        label: new Date(`${date}T12:00:00`).toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
        }),
        count,
      })),
    };
  }

  async listRecords(
    tenantId: string,
    query: { page: number; limit: number; search?: string },
  ): Promise<PaginatedResult<OwnershipRecordSummary>> {
    const where: Prisma.PropertyOwnerWhereInput = {
      property: {
        tenantId,
        deletedAt: null,
        ...(query.search
          ? {
              OR: [
                { name: { contains: query.search, mode: 'insensitive' } },
                { propertyCode: { contains: query.search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      owner: { deletedAt: null },
    };

    const [total, rows] = await Promise.all([
      this.prisma.propertyOwner.count({ where }),
      this.prisma.propertyOwner.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ allocatedAt: 'desc' }],
        include: {
          property: {
            select: { id: true, name: true, propertyCode: true },
          },
          owner: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
      }),
    ]);

    return {
      data: rows.map((row) => this.toRecordSummary(row)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async listHistory(
    tenantId: string,
    query: { page: number; limit: number; search?: string; propertyId?: string },
  ): Promise<PaginatedResult<OwnershipEventSummary>> {
    const where: Prisma.PropertyOwnershipEventWhereInput = {
      tenantId,
      ...(query.propertyId ? { propertyId: query.propertyId } : {}),
      ...(query.search
        ? {
            OR: [
              {
                property: {
                  name: { contains: query.search, mode: 'insensitive' },
                },
              },
              {
                owner: {
                  firstName: { contains: query.search, mode: 'insensitive' },
                },
              },
              {
                owner: {
                  lastName: { contains: query.search, mode: 'insensitive' },
                },
              },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.propertyOwnershipEvent.count({ where }),
      this.prisma.propertyOwnershipEvent.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
        include: {
          property: { select: { id: true, name: true } },
          owner: { select: { id: true, firstName: true, lastName: true } },
          fromOwner: { select: { id: true, firstName: true, lastName: true } },
        },
      }),
    ]);

    return {
      data: rows.map((row) => this.toEventSummary(row)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async listCoOwnership(
    tenantId: string,
    query: { page: number; limit: number; search?: string },
  ): Promise<PaginatedResult<CoOwnershipSummary>> {
    const properties = await this.prisma.property.findMany({
      where: {
        tenantId,
        deletedAt: null,
        ...(query.search
          ? {
              OR: [
                { name: { contains: query.search, mode: 'insensitive' } },
                { propertyCode: { contains: query.search, mode: 'insensitive' } },
              ],
            }
          : {}),
        owners: { some: {} },
      },
      include: {
        owners: {
          include: {
            owner: {
              select: { id: true, firstName: true, lastName: true },
            },
          },
          orderBy: { ownershipPct: 'desc' },
        },
      },
      orderBy: { name: 'asc' },
    });

    const coOwned = properties.filter((property) => property.owners.length > 1);
    const total = coOwned.length;
    const pageRows = coOwned.slice(
      (query.page - 1) * query.limit,
      query.page * query.limit,
    );

    return {
      data: pageRows.map((property) => ({
        propertyId: property.id,
        propertyName: property.name,
        propertyCode: property.propertyCode,
        ownerCount: property.owners.length,
        totalOwnershipPct: property.owners
          .reduce((sum, row) => sum + Number(row.ownershipPct), 0)
          .toFixed(2),
        owners: property.owners.map((row) => ({
          ownerId: row.owner.id,
          ownerName: `${row.owner.firstName} ${row.owner.lastName}`.trim(),
          ownershipPct: row.ownershipPct.toString(),
        })),
      })),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async listRecordsGrouped(
    tenantId: string,
    query: { page: number; limit: number; search?: string },
  ) {
    const properties = await this.prisma.property.findMany({
      where: {
        tenantId,
        deletedAt: null,
        ...(query.search
          ? {
              OR: [
                { name: { contains: query.search, mode: 'insensitive' } },
                { propertyCode: { contains: query.search, mode: 'insensitive' } },
              ],
            }
          : {}),
        owners: { some: {} },
      },
      include: {
        owners: {
          include: {
            owner: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
          orderBy: { ownershipPct: 'desc' },
        },
      },
      orderBy: { name: 'asc' },
    });

    const total = properties.length;
    const pageRows = properties.slice(
      (query.page - 1) * query.limit,
      query.page * query.limit,
    );

    return {
      data: pageRows.map((property) => ({
        propertyId: property.id,
        propertyName: property.name,
        propertyCode: property.propertyCode,
        ownerCount: property.owners.length,
        totalOwnershipPct: property.owners
          .reduce((sum, row) => sum + Number(row.ownershipPct), 0)
          .toFixed(2),
        owners: property.owners.map((row) => ({
          ownerId: row.owner.id,
          ownerName: `${row.owner.firstName} ${row.owner.lastName}`.trim(),
          ownerEmail: row.owner.email,
          ownershipPct: row.ownershipPct.toString(),
          allocatedAt: row.allocatedAt.toISOString(),
        })),
      })),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async validateTransferRequest(
    tenantId: string,
    input: TransferPropertyOwnershipInput,
  ): Promise<void> {
    if (input.fromOwnerId === input.toOwnerId) {
      throw new BadRequestException('Cannot transfer ownership to the same owner');
    }

    await this.requireProperty(tenantId, input.propertyId);
    await this.requireOwner(tenantId, input.fromOwnerId);
    await this.requireOwner(tenantId, input.toOwnerId);

    const fromRecord = await this.prisma.propertyOwner.findUnique({
      where: {
        propertyId_ownerId: {
          propertyId: input.propertyId,
          ownerId: input.fromOwnerId,
        },
      },
    });

    if (!fromRecord) {
      throw new NotFoundException('Source owner is not linked to this property');
    }

    const transferPct = input.ownershipPct;
    const fromPct = Number(fromRecord.ownershipPct);

    if (transferPct <= 0 || transferPct > fromPct) {
      throw new BadRequestException(
        'Transfer percentage must be greater than 0 and not exceed the source owner share',
      );
    }
  }

  async allocate(
    tenantId: string,
    input: AllocatePropertyOwnerInput,
    context?: OwnershipActionContext,
  ): Promise<OwnershipRecordSummary> {
    await this.requireProperty(tenantId, input.propertyId);
    const owner = await this.requireOwner(tenantId, input.ownerId);

    await this.assertPropertyOwnershipWithinLimit(
      input.propertyId,
      input.ownerId,
      input.ownershipPct,
    );

    const existing = await this.prisma.propertyOwner.findUnique({
      where: {
        propertyId_ownerId: {
          propertyId: input.propertyId,
          ownerId: input.ownerId,
        },
      },
    });

    const row = await this.prisma.propertyOwner.upsert({
      where: {
        propertyId_ownerId: {
          propertyId: input.propertyId,
          ownerId: input.ownerId,
        },
      },
      create: {
        propertyId: input.propertyId,
        ownerId: input.ownerId,
        ownershipPct: input.ownershipPct,
      },
      update: { ownershipPct: input.ownershipPct },
      include: {
        property: { select: { id: true, name: true, propertyCode: true } },
        owner: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
    });

    const event = await this.prisma.propertyOwnershipEvent.create({
      data: {
        tenantId,
        propertyId: input.propertyId,
        ownerId: input.ownerId,
        eventType: existing ? 'updated' : 'allocated',
        ownershipPct: input.ownershipPct,
        previousPct: existing?.ownershipPct ?? null,
        notes: input.notes,
        actorUserId: context?.actorUserId ?? null,
        requestId: context?.requestId ?? null,
      },
    });

    await this.audit.log({
      tenantId,
      propertyId: input.propertyId,
      ownerId: input.ownerId,
      eventId: event.id,
      requestId: context?.requestId,
      actorUserId: context?.actorUserId,
      action: existing ? 'allocation_updated' : 'allocated',
      summary: `${existing ? 'Updated' : 'Allocated'} ${input.ownershipPct}% ownership for ${owner.firstName} ${owner.lastName}`.trim(),
      metadata: {
        ownershipPct: input.ownershipPct,
        previousPct: existing ? Number(existing.ownershipPct) : null,
      },
    });

    return { ...this.toRecordSummary(row), eventId: event.id };
  }

  async validateAllocationRequest(
    tenantId: string,
    input: AllocatePropertyContactsInput,
  ) {
    await this.requireProperty(tenantId, input.propertyId);
    await this.assertPropertyNotFullyAllocated(input.propertyId);

    const contactIds = input.allocations.map((item) => item.contactId);
    if (new Set(contactIds).size !== contactIds.length) {
      throw new BadRequestException('Duplicate contacts are not allowed');
    }

    const totalPct = input.allocations.reduce(
      (sum, item) => sum + item.ownershipPct,
      0,
    );
    if (totalPct > 100) {
      throw new BadRequestException(
        'Total ownership percentage cannot exceed 100%',
      );
    }

    const resolvedAllocations = [];
    for (const allocation of input.allocations) {
      const owner = await this.resolveOwnerFromContact(
        tenantId,
        allocation.contactId,
      );
      resolvedAllocations.push({
        ownerId: owner.id,
        ownershipPct: allocation.ownershipPct,
      });
    }

    await this.assertBatchPropertyOwnershipWithinLimit(
      input.propertyId,
      resolvedAllocations,
    );
  }

  async requireAllocationRecord(
    tenantId: string,
    propertyId: string,
    ownerId: string,
  ) {
    await this.requireProperty(tenantId, propertyId);
    const existing = await this.prisma.propertyOwner.findUnique({
      where: { propertyId_ownerId: { propertyId, ownerId } },
    });
    if (!existing) {
      throw new NotFoundException('Ownership record not found');
    }
    return existing;
  }

  async allocateFromContacts(
    tenantId: string,
    input: AllocatePropertyContactsInput,
    context?: OwnershipActionContext,
  ) {
    await this.validateAllocationRequest(tenantId, input);

    const resolvedAllocations = [];
    for (const allocation of input.allocations) {
      const owner = await this.resolveOwnerFromContact(
        tenantId,
        allocation.contactId,
      );
      resolvedAllocations.push({
        ownerId: owner.id,
        ownershipPct: allocation.ownershipPct,
      });
    }

    const records: OwnershipRecordSummary[] = [];

    for (const resolved of resolvedAllocations) {
      const record = await this.allocate(
        tenantId,
        {
          propertyId: input.propertyId,
          ownerId: resolved.ownerId,
          ownershipPct: resolved.ownershipPct,
          notes: input.notes,
        },
        context,
      );
      records.push(record);
    }

    return records;
  }

  async allocateFromContactsWithDocuments(
    tenantId: string,
    input: AllocatePropertyContactsInput,
    files: UploadedOwnershipDocumentFile[],
    documentTypes: string[],
  ) {
    const records = await this.allocateFromContacts(tenantId, input);
    const primaryEventId = records[0]?.eventId;
    const primaryOwnerId = records[0]?.ownerId;

    const documents = files.length
      ? await this.documents.uploadDocuments(tenantId, {
          propertyId: input.propertyId,
          eventId: primaryEventId,
          ownerId: primaryOwnerId,
          files,
          documentTypes,
        })
      : [];

    return {
      propertyId: input.propertyId,
      records,
      documents,
    };
  }

  async resolveOwnerFromContact(tenantId: string, contactId: string) {
    const contact = await this.prisma.crmContact.findFirst({
      where: { id: contactId, tenantId, deletedAt: null },
    });

    if (!contact) {
      throw new NotFoundException('CRM contact not found');
    }

    const existing = await this.prisma.owner.findFirst({
      where: { tenantId, contactId, deletedAt: null },
    });

    if (existing) {
      return existing;
    }

    return this.prisma.owner.create({
      data: {
        tenantId,
        contactId: contact.id,
        firstName: contact.firstName,
        lastName: contact.lastName,
        email: contact.email,
        phone: contact.phone,
      },
    });
  }

  async updateAllocation(
    tenantId: string,
    propertyId: string,
    ownerId: string,
    input: UpdatePropertyAllocationInput,
    context?: OwnershipActionContext,
  ): Promise<OwnershipRecordSummary> {
    await this.requireProperty(tenantId, propertyId);
    await this.requireOwner(tenantId, ownerId);

    const existing = await this.prisma.propertyOwner.findUnique({
      where: { propertyId_ownerId: { propertyId, ownerId } },
    });

    if (!existing) {
      throw new NotFoundException('Ownership record not found');
    }

    await this.assertPropertyOwnershipWithinLimit(
      propertyId,
      ownerId,
      input.ownershipPct,
    );

    const row = await this.prisma.propertyOwner.update({
      where: { propertyId_ownerId: { propertyId, ownerId } },
      data: { ownershipPct: input.ownershipPct },
      include: {
        property: { select: { id: true, name: true, propertyCode: true } },
        owner: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
    });

    const event = await this.prisma.propertyOwnershipEvent.create({
      data: {
        tenantId,
        propertyId,
        ownerId,
        eventType: 'updated',
        ownershipPct: input.ownershipPct,
        previousPct: existing.ownershipPct,
        notes: input.notes,
        actorUserId: context?.actorUserId ?? null,
        requestId: context?.requestId ?? null,
      },
    });

    await this.audit.log({
      tenantId,
      propertyId,
      ownerId,
      eventId: event.id,
      requestId: context?.requestId,
      actorUserId: context?.actorUserId,
      action: 'allocation_updated',
      summary: `Updated ownership from ${Number(existing.ownershipPct)}% to ${input.ownershipPct}%`,
      metadata: {
        previousPct: Number(existing.ownershipPct),
        ownershipPct: input.ownershipPct,
      },
    });

    return this.toRecordSummary(row);
  }

  async removeAllocation(
    tenantId: string,
    propertyId: string,
    ownerId: string,
    notes?: string,
    context?: OwnershipActionContext,
  ) {
    const existing = await this.requireAllocationRecord(
      tenantId,
      propertyId,
      ownerId,
    );

    await this.prisma.$transaction(async (tx) => {
      const event = await tx.propertyOwnershipEvent.create({
        data: {
          tenantId,
          propertyId,
          ownerId,
          eventType: 'removed',
          ownershipPct: existing.ownershipPct,
          previousPct: existing.ownershipPct,
          notes,
          actorUserId: context?.actorUserId ?? null,
          requestId: context?.requestId ?? null,
        },
      });
      await tx.propertyOwner.delete({
        where: { propertyId_ownerId: { propertyId, ownerId } },
      });

      await this.audit.log({
        tenantId,
        propertyId,
        ownerId,
        eventId: event.id,
        requestId: context?.requestId,
        actorUserId: context?.actorUserId,
        action: 'deallocated',
        summary: `Removed ${Number(existing.ownershipPct)}% ownership allocation`,
        metadata: {
          ownershipPct: Number(existing.ownershipPct),
        },
      });
    });

    return { message: 'Ownership allocation removed' };
  }

  async transfer(
    tenantId: string,
    input: TransferPropertyOwnershipInput,
    context?: OwnershipActionContext,
  ): Promise<{ message: string }> {
    await this.validateTransferRequest(tenantId, input);

    const fromRecord = await this.prisma.propertyOwner.findUnique({
      where: {
        propertyId_ownerId: {
          propertyId: input.propertyId,
          ownerId: input.fromOwnerId,
        },
      },
    });

    if (!fromRecord) {
      throw new NotFoundException('Source owner is not linked to this property');
    }

    const transferPct = input.ownershipPct;
    const fromPct = Number(fromRecord.ownershipPct);

    const toRecord = await this.prisma.propertyOwner.findUnique({
      where: {
        propertyId_ownerId: {
          propertyId: input.propertyId,
          ownerId: input.toOwnerId,
        },
      },
    });

    const remainingFromPct = fromPct - transferPct;
    const toPreviousPct = toRecord ? Number(toRecord.ownershipPct) : 0;
    const toNewPct = toPreviousPct + transferPct;

    await this.prisma.$transaction(async (tx) => {
      if (remainingFromPct <= 0) {
        await tx.propertyOwner.delete({
          where: {
            propertyId_ownerId: {
              propertyId: input.propertyId,
              ownerId: input.fromOwnerId,
            },
          },
        });
        await tx.propertyOwnershipEvent.create({
          data: {
            tenantId,
            propertyId: input.propertyId,
            ownerId: input.fromOwnerId,
            eventType: 'removed',
            ownershipPct: fromRecord.ownershipPct,
            previousPct: fromRecord.ownershipPct,
            notes: input.notes,
            actorUserId: context?.actorUserId ?? null,
            requestId: context?.requestId ?? null,
          },
        });
      } else {
        await tx.propertyOwner.update({
          where: {
            propertyId_ownerId: {
              propertyId: input.propertyId,
              ownerId: input.fromOwnerId,
            },
          },
          data: { ownershipPct: remainingFromPct },
        });
        await tx.propertyOwnershipEvent.create({
          data: {
            tenantId,
            propertyId: input.propertyId,
            ownerId: input.fromOwnerId,
            fromOwnerId: input.toOwnerId,
            eventType: 'transferred',
            ownershipPct: remainingFromPct,
            previousPct: fromRecord.ownershipPct,
            notes: input.notes,
            actorUserId: context?.actorUserId ?? null,
            requestId: context?.requestId ?? null,
          },
        });
      }

      await tx.propertyOwner.upsert({
        where: {
          propertyId_ownerId: {
            propertyId: input.propertyId,
            ownerId: input.toOwnerId,
          },
        },
        create: {
          propertyId: input.propertyId,
          ownerId: input.toOwnerId,
          ownershipPct: transferPct,
        },
        update: { ownershipPct: toNewPct },
      });

      await tx.propertyOwnershipEvent.create({
        data: {
          tenantId,
          propertyId: input.propertyId,
          ownerId: input.toOwnerId,
          fromOwnerId: input.fromOwnerId,
          eventType: toRecord ? 'updated' : 'allocated',
          ownershipPct: toNewPct,
          previousPct: toRecord?.ownershipPct ?? null,
          notes: input.notes,
          actorUserId: context?.actorUserId ?? null,
          requestId: context?.requestId ?? null,
        },
      });

      await tx.propertyOwnershipEvent.create({
        data: {
          tenantId,
          propertyId: input.propertyId,
          ownerId: input.toOwnerId,
          fromOwnerId: input.fromOwnerId,
          eventType: 'transferred',
          ownershipPct: transferPct,
          previousPct: toRecord?.ownershipPct ?? null,
          notes: input.notes,
          actorUserId: context?.actorUserId ?? null,
          requestId: context?.requestId ?? null,
        },
      });
    });

    await this.audit.log({
      tenantId,
      propertyId: input.propertyId,
      ownerId: input.toOwnerId,
      requestId: context?.requestId,
      actorUserId: context?.actorUserId,
      action: 'transferred',
      summary: `Transferred ${transferPct}% ownership`,
      metadata: {
        fromOwnerId: input.fromOwnerId,
        toOwnerId: input.toOwnerId,
        ownershipPct: transferPct,
      },
    });

    return { message: 'Ownership transferred successfully' };
  }

  private async getPropertyOwnershipTotal(propertyId: string): Promise<number> {
    const owners = await this.prisma.propertyOwner.findMany({
      where: { propertyId },
      select: { ownershipPct: true },
    });
    return owners.reduce((sum, row) => sum + Number(row.ownershipPct), 0);
  }

  private async assertPropertyNotFullyAllocated(propertyId: string) {
    const total = await this.getPropertyOwnershipTotal(propertyId);
    if (total >= 100) {
      throw new BadRequestException(
        'This property is fully allocated (100%). No additional ownership can be assigned. Transfer or remove ownership first.',
      );
    }
  }

  private async assertPropertyOwnershipWithinLimit(
    propertyId: string,
    ownerId: string,
    ownershipPct: number,
  ) {
    const otherOwners = await this.prisma.propertyOwner.findMany({
      where: { propertyId, NOT: { ownerId } },
    });
    const otherTotal = otherOwners.reduce(
      (sum, row) => sum + Number(row.ownershipPct),
      0,
    );

    if (otherTotal + ownershipPct > 100) {
      throw new BadRequestException(
        `Total ownership cannot exceed 100%. Other owners already hold ${otherTotal.toFixed(2)}%.`,
      );
    }
  }

  private async assertBatchPropertyOwnershipWithinLimit(
    propertyId: string,
    allocations: Array<{ ownerId: string; ownershipPct: number }>,
  ) {
    const updatingOwnerIds = new Set(allocations.map((item) => item.ownerId));
    const batchTotal = allocations.reduce(
      (sum, item) => sum + item.ownershipPct,
      0,
    );

    if (batchTotal > 100) {
      throw new BadRequestException(
        'Total ownership percentage cannot exceed 100%',
      );
    }

    const otherOwners = await this.prisma.propertyOwner.findMany({
      where: {
        propertyId,
        ownerId: { notIn: [...updatingOwnerIds] },
      },
    });
    const otherTotal = otherOwners.reduce(
      (sum, row) => sum + Number(row.ownershipPct),
      0,
    );

    if (otherTotal + batchTotal > 100) {
      throw new BadRequestException(
        `Total ownership cannot exceed 100%. Other owners already hold ${otherTotal.toFixed(2)}%, leaving ${Math.max(0, 100 - otherTotal).toFixed(2)}% available.`,
      );
    }
  }

  private async requireProperty(tenantId: string, propertyId: string) {
    const property = await this.prisma.property.findFirst({
      where: { id: propertyId, tenantId, deletedAt: null },
    });
    if (!property) {
      throw new NotFoundException('Property not found');
    }
    return property;
  }

  private async requireOwner(tenantId: string, ownerId: string) {
    const owner = await this.prisma.owner.findFirst({
      where: { id: ownerId, tenantId, deletedAt: null },
    });
    if (!owner) {
      throw new NotFoundException('Owner not found');
    }
    return owner;
  }

  private toRecordSummary(row: {
    propertyId: string;
    ownerId: string;
    ownershipPct: Prisma.Decimal;
    allocatedAt: Date;
    updatedAt: Date;
    property: { id: string; name: string; propertyCode: string | null };
    owner: {
      id: string;
      firstName: string;
      lastName: string;
      email: string | null;
    };
  }): OwnershipRecordSummary {
    return {
      propertyId: row.property.id,
      propertyName: row.property.name,
      propertyCode: row.property.propertyCode,
      ownerId: row.owner.id,
      ownerName: `${row.owner.firstName} ${row.owner.lastName}`.trim(),
      ownerEmail: row.owner.email,
      ownershipPct: row.ownershipPct.toString(),
      allocatedAt: row.allocatedAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private toEventSummary(row: {
    id: string;
    propertyId: string;
    ownerId: string;
    fromOwnerId: string | null;
    eventType: 'allocated' | 'updated' | 'transferred' | 'removed';
    ownershipPct: Prisma.Decimal;
    previousPct: Prisma.Decimal | null;
    notes: string | null;
    createdAt: Date;
    property: { id: string; name: string };
    owner: { id: string; firstName: string; lastName: string };
    fromOwner: { id: string; firstName: string; lastName: string } | null;
  }): OwnershipEventSummary {
    return {
      id: row.id,
      propertyId: row.property.id,
      propertyName: row.property.name,
      ownerId: row.owner.id,
      ownerName: `${row.owner.firstName} ${row.owner.lastName}`.trim(),
      fromOwnerId: row.fromOwner?.id ?? null,
      fromOwnerName: row.fromOwner
        ? `${row.fromOwner.firstName} ${row.fromOwner.lastName}`.trim()
        : null,
      eventType: row.eventType,
      ownershipPct: row.ownershipPct.toString(),
      previousPct: row.previousPct?.toString() ?? null,
      notes: row.notes,
      createdAt: row.createdAt.toISOString(),
    };
  }
}
