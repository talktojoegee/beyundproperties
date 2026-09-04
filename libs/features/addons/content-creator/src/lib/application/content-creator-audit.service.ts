import { Injectable } from '@nestjs/common';
import { PrismaService, Prisma, CreatorAuditAction } from '@saas/database';

@Injectable()
export class ContentCreatorAuditService {
  constructor(private readonly prisma: PrismaService) {}

  async log(input: {
    tenantId: string;
    membershipId?: string;
    action: CreatorAuditAction;
    resourceType: string;
    resourceId?: string;
    details?: Record<string, unknown>;
    ipAddress?: string;
    userAgent?: string;
  }) {
    return this.prisma.creatorAuditLog.create({
      data: {
        tenantId: input.tenantId,
        membershipId: input.membershipId,
        action: input.action,
        resourceType: input.resourceType,
        resourceId: input.resourceId,
        details: (input.details ?? {}) as Prisma.InputJsonValue,
        ipAddress: input.ipAddress,
        userAgent: input.userAgent,
      },
    });
  }

  async listRecent(tenantId: string, limit = 20) {
    return this.prisma.creatorAuditLog.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }
}
