import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PasswordService } from '@saas/auth/password';
import { TokenService } from '@saas/auth/token';
import { PrismaService } from '@saas/database';
import { Request } from 'express';
import { PlatformAdminActivityService } from './platform-admin-activity.service';

@Injectable()
export class PlatformAuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly password: PasswordService,
    private readonly tokens: TokenService,
    private readonly activity: PlatformAdminActivityService,
  ) {}

  async login(input: { email: string; password: string }, req: Request) {
    const admin = await this.prisma.adminUser.findUnique({
      where: { email: input.email.toLowerCase() },
    });

    if (!admin) {
      throw new UnauthorizedException('Invalid credentials');
    }
    if (admin.status !== 'active') {
      throw new ForbiddenException('Admin account is not active');
    }

    const ok = await this.password.compare(input.password, admin.passwordHash);
    if (!ok) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const session = await this.prisma.adminSession.create({
      data: {
        adminUserId: admin.id,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent']?.toString() ?? null,
      },
    });

    await this.prisma.adminUser.update({
      where: { id: admin.id },
      data: { lastLoginAt: new Date() },
    });

    this.activity.record({
      adminUserId: admin.id,
      actorAdminUserId: admin.id,
      action: 'login',
      summary: 'Signed in to Control Centre',
      ipAddress: req.ip,
      metadata: { sessionId: session.id },
    });

    return {
      ...this.issueTokens(admin.id, admin.email, session.id),
      user: await this.toAdminProfile(admin.id),
    };
  }

  async refresh(refreshToken: string) {
    let payload: { sub: string; email: string; sessionId: string };
    try {
      payload = this.tokens.verifyRefreshToken(refreshToken);
    } catch {
      throw new UnauthorizedException('Session expired. Sign in again.');
    }

    if (!payload.sub || !payload.sessionId) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const session = await this.prisma.adminSession.findUnique({
      where: { id: payload.sessionId },
      include: {
        adminUser: { select: { id: true, email: true, status: true } },
      },
    });

    if (!session || session.adminUserId !== payload.sub) {
      throw new UnauthorizedException('Session expired. Sign in again.');
    }
    if (session.adminUser.status !== 'active') {
      throw new ForbiddenException('Admin account is not active');
    }

    await this.prisma.adminSession.update({
      where: { id: session.id },
      data: { lastActiveAt: new Date() },
    });

    return {
      ...this.issueTokens(
        session.adminUser.id,
        session.adminUser.email,
        session.id,
      ),
      user: await this.toAdminProfile(session.adminUser.id),
    };
  }

  async logout(sessionId: string | undefined) {
    if (!sessionId) {
      return { message: 'Logged out' };
    }
    await this.prisma.adminSession.deleteMany({
      where: { id: sessionId },
    });
    return { message: 'Logged out' };
  }

  async me(adminUserId: string) {
    return this.toAdminProfile(adminUserId);
  }

  private issueTokens(adminId: string, email: string, sessionId: string) {
    const payload = { sub: adminId, email, sessionId };
    return {
      accessToken: this.tokens.createAccessToken(payload),
      refreshToken: this.tokens.createRefreshToken(payload),
      expiresIn: this.tokens.getAccessExpiresInSeconds(),
    };
  }

  private async toAdminProfile(adminUserId: string) {
    const admin = await this.prisma.adminUser.findUnique({
      where: { id: adminUserId },
      include: {
        roles: {
          include: {
            role: {
              include: {
                permissions: { include: { permission: true } },
              },
            },
          },
        },
      },
    });

    if (!admin) {
      throw new UnauthorizedException('Admin account not found');
    }
    if (admin.status !== 'active') {
      throw new ForbiddenException('Admin account is not active');
    }

    const firstName = admin.firstName?.trim() ?? '';
    const lastName = admin.lastName?.trim() ?? '';
    const name = [firstName, lastName].filter(Boolean).join(' ') || admin.email;
    const initials = (
      `${firstName.charAt(0)}${lastName.charAt(0)}`.trim() ||
      admin.email.slice(0, 2)
    ).toUpperCase();

    const roles = admin.roles
      .filter((item) => !item.role.deletedAt)
      .map((item) => ({
        id: item.role.id,
        slug: item.role.slug,
        name: item.role.name,
      }));

    const permissions = [
      ...new Set(
        admin.roles.flatMap((item) =>
          item.role.deletedAt
            ? []
            : item.role.permissions.map((rp) => rp.permission.slug),
        ),
      ),
    ];

    return {
      id: admin.id,
      email: admin.email,
      firstName: admin.firstName,
      lastName: admin.lastName,
      name,
      initials,
      role: roles.map((row) => row.name).join(', ') || 'Operator',
      roles,
      permissions,
      isAdmin: true as const,
    };
  }
}
