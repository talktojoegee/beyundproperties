import { Injectable } from '@nestjs/common';
import {
  AuthSession,
  ITokenRepository,
  TOKEN_REPOSITORY,
} from '@saas/domain-identity';
import { PrismaService, Prisma } from '@saas/database';

@Injectable()
export class PrismaTokenRepository implements ITokenRepository {
  constructor(private readonly prisma: PrismaService) {}

  async createRefreshToken(input: {
    userId: string;
    tenantId?: string;
    tokenHash: string;
    expiresAt: Date;
    ipAddress?: string;
    deviceInfo?: Record<string, unknown>;
  }): Promise<{ id: string }> {
    const token = await this.prisma.refreshToken.create({
      data: {
        userId: input.userId,
        tenantId: input.tenantId,
        tokenHash: input.tokenHash,
        expiresAt: input.expiresAt,
        ipAddress: input.ipAddress,
        deviceInfo: (input.deviceInfo ?? {}) as Prisma.InputJsonValue,
      },
    });
    return { id: token.id };
  }

  async createSession(input: {
    userId: string;
    tenantId?: string;
    refreshTokenId: string;
    deviceName?: string;
    deviceType?: string;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<{ id: string }> {
    const session = await this.prisma.userSession.create({
      data: {
        userId: input.userId,
        tenantId: input.tenantId,
        refreshTokenId: input.refreshTokenId,
        deviceName: input.deviceName,
        deviceType: input.deviceType,
        ipAddress: input.ipAddress,
        userAgent: input.userAgent,
      },
    });
    return { id: session.id };
  }

  async findRefreshTokenByHash(tokenHash: string) {
    const token = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
    });
    if (!token) {
      return null;
    }
    return {
      id: token.id,
      userId: token.userId,
      tenantId: token.tenantId,
      expiresAt: token.expiresAt,
      revokedAt: token.revokedAt,
    };
  }

  async revokeRefreshToken(id: string): Promise<void> {
    await this.prisma.refreshToken.update({
      where: { id },
      data: { revokedAt: new Date() },
    });
  }

  async revokeAllUserTokens(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async touchSession(sessionId: string): Promise<void> {
    await this.prisma.userSession.update({
      where: { id: sessionId },
      data: { lastActiveAt: new Date() },
    });
  }

  async listSessions(
    userId: string,
    currentSessionId: string,
  ): Promise<AuthSession[]> {
    const sessions = await this.prisma.userSession.findMany({
      where: { userId },
      orderBy: { lastActiveAt: 'desc' },
    });

    return sessions.map((session: Prisma.UserSessionGetPayload<object>) => ({
      id: session.id,
      deviceName: session.deviceName,
      deviceType: session.deviceType,
      ipAddress: session.ipAddress,
      userAgent: session.userAgent,
      lastActiveAt: session.lastActiveAt,
      createdAt: session.createdAt,
      isCurrent: session.id === currentSessionId,
    }));
  }

  async revokeSession(sessionId: string, userId: string): Promise<boolean> {
    const session = await this.prisma.userSession.findFirst({
      where: { id: sessionId, userId },
      include: { refreshToken: true },
    });

    if (!session) {
      return false;
    }

    await this.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      if (session.refreshTokenId) {
        await tx.refreshToken.update({
          where: { id: session.refreshTokenId },
          data: { revokedAt: new Date() },
        });
      }
      await tx.userSession.delete({ where: { id: sessionId } });
    });

    return true;
  }

  async createPasswordResetToken(input: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.passwordResetToken.updateMany({
        where: { userId: input.userId, usedAt: null },
        data: { usedAt: new Date() },
      });
      await tx.passwordResetToken.create({
        data: input,
      });
    });
  }

  async consumePasswordResetToken(
    tokenHash: string,
  ): Promise<{ userId: string } | null> {
    const token = await this.prisma.passwordResetToken.findFirst({
      where: {
        tokenHash,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
    });

    if (!token) {
      return null;
    }

    await this.prisma.passwordResetToken.updateMany({
      where: { userId: token.userId, usedAt: null },
      data: { usedAt: new Date() },
    });

    return { userId: token.userId };
  }

  async createEmailVerificationToken(input: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void> {
    await this.prisma.emailVerificationToken.create({
      data: input,
    });
  }

  async consumeEmailVerificationToken(
    tokenHash: string,
  ): Promise<{ userId: string } | null> {
    const token = await this.prisma.emailVerificationToken.findFirst({
      where: {
        tokenHash,
        verifiedAt: null,
        expiresAt: { gt: new Date() },
      },
    });

    if (!token) {
      return null;
    }

    await this.prisma.emailVerificationToken.update({
      where: { id: token.id },
      data: { verifiedAt: new Date() },
    });

    return { userId: token.userId };
  }
}

export const tokenRepositoryProvider = {
  provide: TOKEN_REPOSITORY,
  useClass: PrismaTokenRepository,
};
