import { Injectable } from '@nestjs/common';
import { Prisma } from '@saas/database';
import { PrismaService } from '@saas/database';

export type PlatformAdminActivityAction =
  | 'login'
  | 'password_changed'
  | 'profile_updated'
  | 'role_updated'
  | 'status_changed'
  | 'account_created'
  | 'sessions_revoked';

@Injectable()
export class PlatformAdminActivityService {
  constructor(private readonly prisma: PrismaService) {}

  record(input: {
    adminUserId: string;
    actorAdminUserId?: string | null;
    action: PlatformAdminActivityAction;
    summary: string;
    metadata?: Record<string, unknown>;
    ipAddress?: string | null;
  }) {
    void this.prisma.platformAdminActivityLog
      .create({
        data: {
          adminUserId: input.adminUserId,
          actorAdminUserId: input.actorAdminUserId ?? null,
          action: input.action,
          summary: input.summary,
          metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
          ipAddress: input.ipAddress ?? null,
        },
      })
      .catch(() => undefined);
  }
}
