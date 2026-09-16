import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
  forwardRef,
  Inject,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ADDON_TRIAL_DAYS,
  DEFAULT_TENANT_INDUSTRY_ID,
  SYSTEM_ROLES,
} from '@saas/constants';
import { AuthContext } from '@saas/domain-identity';
import { PrismaService, Prisma } from '@saas/database';
import { formatTenantSlug } from '@saas/validation';
import { AddonLifecycleService } from '@saas/marketplace/lifecycle';
import { RoleService } from '@saas/permissions';
import { AuthResult, AuthService } from './auth.service';
import {
  createOAuthNonce,
  OAuthIntent,
  OAuthProviderName,
  signOAuthState,
  verifyOAuthState,
} from './oauth-state.util';
import { OAuthProfile, OAuthProviderService } from './oauth-provider.service';

const OAUTH_STATE_COOKIE = 'oauth_state';

@Injectable()
export class OAuthService {
  constructor(
    private readonly configService: ConfigService,
    private readonly oauthProviderService: OAuthProviderService,
    @Inject(forwardRef(() => AuthService))
    private readonly authService: AuthService,
    private readonly prisma: PrismaService,
    private readonly roleService: RoleService,
    @Inject(forwardRef(() => AddonLifecycleService))
    private readonly addonLifecycle: AddonLifecycleService,
  ) {}

  getStateCookieName(): string {
    return OAUTH_STATE_COOKIE;
  }

  startAuthorization(
    provider: OAuthProviderName,
    intent: OAuthIntent,
  ): { url: string; stateCookie: { name: string; value: string } } {
    if (!this.oauthProviderService.isProviderConfigured(provider)) {
      throw new BadRequestException(
        `${provider === 'google' ? 'Google' : 'Facebook'} sign-in is not configured yet.`,
      );
    }

    const nonce = createOAuthNonce();
    const secret = this.getStateSecret();
    const state = signOAuthState(secret, { intent, nonce });

    return {
      url: this.oauthProviderService.getAuthorizationUrl(provider, state),
      stateCookie: {
        name: OAUTH_STATE_COOKIE,
        value: nonce,
      },
    };
  }

  async handleCallback(
    provider: OAuthProviderName,
    code: string | undefined,
    state: string | undefined,
    stateCookie: string | undefined,
    context: AuthContext,
  ): Promise<AuthResult> {
    if (!code) {
      throw new BadRequestException('OAuth authorization was cancelled.');
    }

    if (!state || !stateCookie) {
      throw new BadRequestException('Invalid OAuth state. Please try again.');
    }

    const parsedState = verifyOAuthState(this.getStateSecret(), state);
    if (!parsedState || parsedState.nonce !== stateCookie) {
      throw new BadRequestException('Invalid OAuth state. Please try again.');
    }

    const profile = await this.oauthProviderService.exchangeCode(
      provider,
      code,
    );

    return this.completeOAuthSignIn(profile, parsedState.intent, context);
  }

  private async completeOAuthSignIn(
    profile: OAuthProfile,
    intent: OAuthIntent,
    context: AuthContext,
  ): Promise<AuthResult> {
    const existingLink = await this.prisma.userOAuthAccount.findUnique({
      where: {
        provider_providerUserId: {
          provider: profile.provider,
          providerUserId: profile.providerUserId,
        },
      },
      include: {
        user: true,
      },
    });

    if (existingLink?.user.deletedAt) {
      throw new UnauthorizedException('Account is not available.');
    }

    if (existingLink) {
      await this.syncOAuthUserProfile(existingLink.userId, profile);
      return this.authService.issueOAuthSession(existingLink.userId, context);
    }

    const userByEmail = await this.prisma.user.findFirst({
      where: { email: profile.email, deletedAt: null },
    });

    if (userByEmail) {
      await this.linkOAuthAccount(userByEmail.id, profile);
      await this.syncOAuthUserProfile(userByEmail.id, profile);
      return this.authService.issueOAuthSession(userByEmail.id, context);
    }

    if (intent === 'signin') {
      throw new UnauthorizedException(
        'No account found for this provider. Please sign up first.',
      );
    }

    return this.registerOAuthUser(profile, context);
  }

  private async registerOAuthUser(
    profile: OAuthProfile,
    context: AuthContext,
  ): Promise<AuthResult> {
    const email = profile.email.toLowerCase();
    const firstName = profile.firstName?.trim() || 'User';
    const lastName = profile.lastName?.trim() || '';
    const tenantName =
      firstName && lastName
        ? `${firstName} ${lastName}`.trim()
        : `${firstName}'s Workspace`;
    const tenantSlug = await this.resolveUniqueTenantSlug(
      formatTenantSlug(tenantName),
    );

    let userId = '';
    let tenantId = '';

    try {
      const result = await this.prisma.$transaction(async (tx) => {
        const tenant = await tx.tenant.create({
          data: {
            slug: tenantSlug,
            name: tenantName,
            industryId: DEFAULT_TENANT_INDUSTRY_ID,
            status: 'trial',
            trialEndsAt: new Date(Date.now() + ADDON_TRIAL_DAYS * 86_400_000),
          },
        });

        const user = await tx.user.create({
          data: {
            email,
            firstName,
            lastName: lastName || null,
            avatarUrl: profile.avatarUrl,
            emailVerified: profile.emailVerified,
            emailVerifiedAt: profile.emailVerified ? new Date() : null,
          },
        });

        await tx.userOAuthAccount.create({
          data: {
            userId: user.id,
            provider: profile.provider,
            providerUserId: profile.providerUserId,
            email,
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

        await this.roleService.assignSystemRoleBySlug(
          membership.id,
          SYSTEM_ROLES.TENANT_OWNER,
          tx,
        );

        return { userId: user.id, tenantId: tenant.id };
      });
      tenantId = result.tenantId;
      userId = result.userId;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'This email is already registered. Please sign in instead.',
        );
      }
      throw error;
    }

    await this.addonLifecycle.ensureCoreAddonsForTenant(tenantId);

    return this.authService.issueOAuthSession(userId, context);
  }

  private async linkOAuthAccount(
    userId: string,
    profile: OAuthProfile,
  ): Promise<void> {
    await this.prisma.userOAuthAccount.upsert({
      where: {
        userId_provider: {
          userId,
          provider: profile.provider,
        },
      },
      create: {
        userId,
        provider: profile.provider,
        providerUserId: profile.providerUserId,
        email: profile.email,
      },
      update: {
        providerUserId: profile.providerUserId,
        email: profile.email,
      },
    });
  }

  private async syncOAuthUserProfile(
    userId: string,
    profile: OAuthProfile,
  ): Promise<void> {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
    });
    if (!user) {
      return;
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        firstName: user.firstName ?? profile.firstName,
        lastName: user.lastName ?? profile.lastName,
        avatarUrl: user.avatarUrl ?? profile.avatarUrl,
        emailVerified: user.emailVerified || profile.emailVerified,
        emailVerifiedAt:
          user.emailVerified || !profile.emailVerified
            ? user.emailVerifiedAt
            : new Date(),
        lastLoginAt: new Date(),
      },
    });
  }

  private async resolveUniqueTenantSlug(base: string): Promise<string> {
    let slug = base;
    let suffix = 1;

    while (
      await this.prisma.tenant.findFirst({
        where: { slug, deletedAt: null },
        select: { id: true },
      })
    ) {
      suffix += 1;
      slug = `${base}-${suffix}`.slice(0, 63);
    }

    return slug;
  }

  private getStateSecret(): string {
    return (
      this.configService.get<string>('JWT_ACCESS_SECRET') ??
      'dev-oauth-state-secret'
    );
  }
}

export { OAUTH_STATE_COOKIE };
