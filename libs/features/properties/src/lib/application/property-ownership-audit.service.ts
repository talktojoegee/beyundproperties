import { Injectable } from '@nestjs/common';
import { Prisma, PrismaService } from '@saas/database';
import { listPropertyOwnershipAuditLogsSchema } from '@saas/validation';
import { z } from 'zod';

export type PropertyOwnershipAuditInput = {
  tenantId: string;
  propertyId?: string | null;
  ownerId?: string | null;
  requestId?: string | null;
  eventId?: string | null;
  actorUserId?: string | null;
  action: string;
  summary: string;
  metadata?: Record<string, unknown>;
};

@Injectable()
export class PropertyOwnershipAuditService {
  constructor(private readonly prisma: PrismaService) {}

  async log(input: PropertyOwnershipAuditInput) {
    await this.prisma.propertyOwnershipAuditLog.create({
      data: {
        tenantId: input.tenantId,
        propertyId: input.propertyId ?? null,
        ownerId: input.ownerId ?? null,
        requestId: input.requestId ?? null,
        eventId: input.eventId ?? null,
        actorUserId: input.actorUserId ?? null,
        action: input.action,
        summary: input.summary,
        metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
      },
    });
  }

  async list(
    tenantId: string,
    query: z.infer<typeof listPropertyOwnershipAuditLogsSchema>,
  ) {
    const where = {
      tenantId,
      ...(query.propertyId ? { propertyId: query.propertyId } : {}),
      ...(query.ownerId ? { ownerId: query.ownerId } : {}),
      ...(query.requestId ? { requestId: query.requestId } : {}),
      ...(query.contactId
        ? {
            owner: {
              contactId: query.contactId,
            },
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.propertyOwnershipAuditLog.count({ where }),
      this.prisma.propertyOwnershipAuditLog.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
        include: {
          actor: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          property: {
            select: { id: true, name: true, propertyCode: true },
          },
          owner: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              contactId: true,
            },
          },
        },
      }),
    ]);

    return {
      data: rows.map((row) => ({
        id: row.id,
        propertyId: row.propertyId,
        propertyName: row.property?.name ?? null,
        propertyCode: row.property?.propertyCode ?? null,
        ownerId: row.ownerId,
        ownerName: row.owner
          ? `${row.owner.firstName} ${row.owner.lastName}`.trim()
          : null,
        requestId: row.requestId,
        eventId: row.eventId,
        action: row.action,
        summary: row.summary,
        metadata: row.metadata as Record<string, unknown>,
        actor: row.actor
          ? {
              id: row.actor.id,
              name: [row.actor.firstName, row.actor.lastName]
                .filter(Boolean)
                .join(' ')
                .trim(),
              email: row.actor.email,
            }
          : null,
        createdAt: row.createdAt.toISOString(),
      })),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }
}
