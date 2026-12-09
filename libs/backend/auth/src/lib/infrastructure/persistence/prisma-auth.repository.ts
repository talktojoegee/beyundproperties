import { Injectable } from '@nestjs/common';
import { ADDON_TRIAL_DAYS } from '@saas/constants';
import {
  AUTH_REPOSITORY,
  AuthTenant,
  AuthUser,
  IAuthRepository,
  RegisterAccountInput,
} from '@saas/domain-identity';
import { PrismaService, Prisma } from '@saas/database';

@Injectable()
export class PrismaAuthRepository implements IAuthRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findUserByEmail(email: string): Promise<AuthUser | null> {
    const user = await this.prisma.user.findFirst({
      where: {
        email: { equals: email.trim().toLowerCase(), mode: 'insensitive' },
        deletedAt: null,
      },
    });
    return user ? this.toAuthUser(user) : null;
  }

  async findUserById(id: string): Promise<AuthUser | null> {
    const user = await this.prisma.user.findFirst({
      where: { id, deletedAt: null },
    });
    return user ? this.toAuthUser(user) : null;
  }

  async emailExists(email: string): Promise<boolean> {
    const count = await this.prisma.user.count({
      where: { email: email.toLowerCase(), deletedAt: null },
    });
    return count > 0;
  }

  async tenantSlugExists(slug: string): Promise<boolean> {
    const count = await this.prisma.tenant.count({
      where: { slug: slug.toLowerCase(), deletedAt: null },
    });
    return count > 0;
  }

  async createAccount(input: RegisterAccountInput): Promise<{
    user: AuthUser;
    tenant: AuthTenant;
    membershipId: string;
  }> {
    type CreateAccountTxResult = {
      tenant: Prisma.TenantGetPayload<object>;
      user: Prisma.UserGetPayload<object>;
      membership: Prisma.TenantMembershipGetPayload<object>;
    };

    const result = (await this.prisma.$transaction(
      async (tx: Prisma.TransactionClient) => {
        const tenant = await tx.tenant.create({
          data: {
            slug: input.tenantSlug.toLowerCase(),
            name: input.tenantName,
            industryId: input.industryId,
            status: 'trial',
            trialEndsAt: new Date(Date.now() + ADDON_TRIAL_DAYS * 86_400_000),
          },
        });

        const user = await tx.user.create({
          data: {
            email: input.email.toLowerCase(),
            passwordHash: input.password,
            firstName: input.firstName,
            lastName: input.lastName,
          },
        });

        const membership = await tx.tenantMembership.create({
          data: {
            tenantId: tenant.id,
            userId: user.id,
            isOwner: true,
            status: 'active',
          },
        });

        return { tenant, user, membership };
      },
    )) as CreateAccountTxResult;

    return {
      user: this.toAuthUser(result.user),
      tenant: this.toAuthTenant(result.tenant),
      membershipId: result.membership.id,
    };
  }

  async resolveMembership(
    userId: string,
    tenantSlug?: string,
  ): Promise<{ tenant: AuthTenant; membershipId: string } | null> {
    const membership = await this.prisma.tenantMembership.findFirst({
      where: {
        userId,
        deletedAt: null,
        status: 'active',
        ...(tenantSlug
          ? { tenant: { slug: tenantSlug.toLowerCase(), deletedAt: null } }
          : {}),
      },
      include: { tenant: true },
      orderBy: { joinedAt: 'asc' },
    });

    if (!membership || membership.tenant.deletedAt) {
      return null;
    }

    return {
      tenant: this.toAuthTenant(membership.tenant),
      membershipId: membership.id,
    };
  }

  async updateLastLogin(userId: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { lastLoginAt: new Date() },
    });
  }

  async setEmailVerified(userId: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        emailVerified: true,
        emailVerifiedAt: new Date(),
      },
    });
  }

  async updatePassword(userId: string, passwordHash: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });
  }

  private toAuthUser(user: {
    id: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
    emailVerified: boolean;
    uiPreferences?: unknown;
  }): AuthUser {
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      emailVerified: user.emailVerified,
      uiPreferences: this.toUiPreferences(user.uiPreferences),
    };
  }

  private toUiPreferences(value: unknown): AuthUser['uiPreferences'] {
    const raw =
      value && typeof value === 'object'
        ? (value as Record<string, unknown>)
        : {};
    const wallpaperRaw =
      raw['wallpaper'] && typeof raw['wallpaper'] === 'object'
        ? (raw['wallpaper'] as Record<string, unknown>)
        : raw;
    const source =
      wallpaperRaw['source'] === 'preset' || wallpaperRaw['source'] === 'custom'
        ? wallpaperRaw['source']
        : 'none';
    return {
      wallpaper: {
        source,
        presetId:
          typeof wallpaperRaw['presetId'] === 'string'
            ? wallpaperRaw['presetId']
            : null,
        customUrl:
          typeof wallpaperRaw['customUrl'] === 'string'
            ? wallpaperRaw['customUrl']
            : null,
      },
    };
  }

  private toAuthTenant(tenant: {
    id: string;
    slug: string;
    name: string;
  }): AuthTenant {
    return {
      id: tenant.id,
      slug: tenant.slug,
      name: tenant.name,
    };
  }
}

export const authRepositoryProvider = {
  provide: AUTH_REPOSITORY,
  useClass: PrismaAuthRepository,
};
