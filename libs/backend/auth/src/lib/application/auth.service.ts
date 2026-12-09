import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  UnauthorizedException,
  forwardRef,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ADDON_TRIAL_DAYS,
  SESSION_TTL_MS,
  SYSTEM_ROLES,
  ANALYTICS_EVENTS,
} from '@saas/constants';
import { PostHogService } from '@saas/analytics';
import {
  AUTH_REPOSITORY,
  AuthContext,
  AuthTokens,
  AuthUser,
  IAuthRepository,
  ITokenRepository,
  LoginInput,
  TOKEN_REPOSITORY,
} from '@saas/domain-identity';
import {
  ForgotPasswordInput,
  RegisterApiInput,
  RegisterInput,
  ResendVerificationInput,
  ResetPasswordInput,
  ChangePasswordInput,
  VerifyEmailInput,
  resolveTenantSlug,
} from '@saas/validation';
import { PrismaService, Prisma } from '@saas/database';
import {
  turnstilePublicConfig,
  verifyTurnstileToken,
} from '@saas/backend-core';
import { addDuration, generateSecureToken, hashToken } from '@saas/utils';
import { RoleService } from '@saas/permissions';
import { AddonLifecycleService } from '@saas/marketplace/lifecycle';
import { EmailService } from '../infrastructure/email/email.service';
import { PasswordService } from './password.service';
import { TokenService } from './token.service';

export interface AuthResult {
  user: AuthUser;
  tenant?: { id: string; slug: string; name: string };
  tokens: AuthTokens;
  sessionId: string;
}

export interface ForgotPasswordResult {
  message: string;
}

const PUBLIC_REGISTER_MIN_MS = 2_500;
const PUBLIC_REGISTER_MAX_MS = 86_400_000;
const PUBLIC_REGISTER_REJECT_MESSAGE =
  'Registration could not be completed. Please try again.';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @Inject(AUTH_REPOSITORY)
    private readonly authRepository: IAuthRepository,
    @Inject(TOKEN_REPOSITORY)
    private readonly tokenRepository: ITokenRepository,
    private readonly passwordService: PasswordService,
    private readonly tokenService: TokenService,
    private readonly emailService: EmailService,
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly roleService: RoleService,
    @Inject(forwardRef(() => AddonLifecycleService))
    private readonly addonLifecycle: AddonLifecycleService,
    private readonly analytics: PostHogService,
  ) {}

  getRegisterConfig() {
    return turnstilePublicConfig(this.configService);
  }

  async assertPublicRegistrationAllowed(
    input: RegisterApiInput,
  ): Promise<void> {
    if (input.website?.trim()) {
      throw new BadRequestException(PUBLIC_REGISTER_REJECT_MESSAGE);
    }

    const elapsed = Date.now() - input.startedAt;
    if (elapsed < PUBLIC_REGISTER_MIN_MS || elapsed > PUBLIC_REGISTER_MAX_MS) {
      throw new BadRequestException(PUBLIC_REGISTER_REJECT_MESSAGE);
    }

    await verifyTurnstileToken(input.turnstileToken, this.configService);
  }

  async register(
    input: RegisterInput,
    context: AuthContext,
  ): Promise<AuthResult> {
    const passwordHash = await this.passwordService.hash(input.password);
    const verificationToken = generateSecureToken();
    const refreshToken = generateSecureToken();
    const email = input.email.toLowerCase();
    const tenantSlug = resolveTenantSlug(input);

    type RegisterAccount = {
      user: AuthUser;
      tenant: { id: string; slug: string; name: string };
      membershipId: string;
      sessionId: string;
    };

    let account: RegisterAccount;

    try {
      account = (await this.prisma.$transaction(async (tx) => {
        await this.resolveExistingRegistration(tx, email);
        await this.resolveSlugConflict(tx, tenantSlug);

        const tenant = await tx.tenant.create({
          data: {
            slug: tenantSlug,
            name: input.tenantName,
            industryId: input.industryId,
            status: 'trial',
            trialEndsAt: new Date(Date.now() + ADDON_TRIAL_DAYS * 86_400_000),
          },
        });

        const user = await tx.user.create({
          data: {
            email,
            passwordHash,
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

        await this.roleService.assignSystemRoleBySlug(
          membership.id,
          SYSTEM_ROLES.TENANT_OWNER,
          tx,
        );

        await tx.emailVerificationToken.create({
          data: {
            userId: user.id,
            tokenHash: hashToken(verificationToken),
            expiresAt: addDuration(new Date(), '24h'),
          },
        });

        const refreshRecord = await tx.refreshToken.create({
          data: {
            userId: user.id,
            tenantId: tenant.id,
            tokenHash: hashToken(refreshToken),
            expiresAt: this.tokenService.getRefreshExpiry(false),
            ipAddress: context.ipAddress,
            deviceInfo: {
              userAgent: context.userAgent,
              deviceName: context.deviceName,
            } as Prisma.InputJsonValue,
          },
        });

        const session = await tx.userSession.create({
          data: {
            userId: user.id,
            tenantId: tenant.id,
            refreshTokenId: refreshRecord.id,
            deviceName: context.deviceName,
            deviceType: context.deviceType,
            ipAddress: context.ipAddress,
            userAgent: context.userAgent,
          },
        });

        return {
          user: {
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            emailVerified: user.emailVerified,
          },
          tenant: {
            id: tenant.id,
            slug: tenant.slug,
            name: tenant.name,
          },
          membershipId: membership.id,
          sessionId: session.id,
        };
      })) as RegisterAccount;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const target = Array.isArray(error.meta?.target)
          ? error.meta.target.join(',')
          : String(error.meta?.target ?? '');
        if (target.includes('email')) {
          throw new ConflictException(
            'This email is already registered. Please sign in instead.',
          );
        }
        if (target.includes('slug')) {
          throw new ConflictException('Tenant slug is already taken');
        }
      }
      throw error;
    }

    await this.addonLifecycle.ensureCoreAddonsForTenant(account.tenant.id);

    await this.roleService.syncMembershipAccess(
      account.membershipId,
      account.tenant.id,
      true,
      { grantActiveAddons: true },
    );

    const industryName = await this.resolveIndustryName(account.tenant.id);

    await this.emailService.sendVerificationEmail({
      email: account.user.email,
      token: verificationToken,
      firstName: account.user.firstName,
      lastName: account.user.lastName,
      tenantName: account.tenant.name,
      tenantId: account.tenant.id,
      industryName,
    });

    await this.emailService.sendWelcomeEmail({
      email: account.user.email,
      firstName: account.user.firstName,
      lastName: account.user.lastName,
      tenantName: account.tenant.name,
      tenantId: account.tenant.id,
      industryName,
    });

    this.analytics.identify({
      distinctId: account.user.id,
      properties: {
        email: account.user.email,
        first_name: account.user.firstName,
        last_name: account.user.lastName,
      },
      tenantId: account.tenant.id,
    });
    this.analytics.capture({
      distinctId: account.user.id,
      event: ANALYTICS_EVENTS.USER_SIGNED_UP,
      tenantId: account.tenant.id,
      tenantSlug: account.tenant.slug,
      tenantName: account.tenant.name,
      properties: {
        industry_id: input.industryId ?? null,
      },
    });

    const accessToken = this.tokenService.createAccessToken({
      sub: account.user.id,
      email: account.user.email,
      sessionId: account.sessionId,
      tenantId: account.tenant.id,
      tenantSlug: account.tenant.slug,
      membershipId: account.membershipId,
    });

    return {
      user: account.user,
      tenant: account.tenant,
      sessionId: account.sessionId,
      tokens: {
        accessToken,
        refreshToken,
        expiresIn: this.tokenService.getAccessExpiresInSeconds(),
      },
    };
  }

  async login(input: LoginInput, context: AuthContext): Promise<AuthResult> {
    const email = input.email.toLowerCase();
    const user = await this.prisma.user.findFirst({
      where: { email, deletedAt: null },
    });

    if (!user?.passwordHash) {
      this.recordAuthAttempt({
        email,
        success: false,
        reason: 'unknown_user',
        context,
      });
      throw new UnauthorizedException('Invalid credentials');
    }

    const valid = await this.passwordService.compare(
      input.password,
      user.passwordHash,
    );

    if (!valid) {
      this.recordAuthAttempt({
        email,
        success: false,
        reason: 'invalid_credentials',
        userId: user.id,
        context,
      });
      throw new UnauthorizedException('Invalid credentials');
    }

    const membership = await this.authRepository.resolveMembership(
      user.id,
      input.tenantSlug,
    );

    if (!membership) {
      this.recordAuthAttempt({
        email,
        success: false,
        reason: 'no_membership',
        userId: user.id,
        context,
      });
      throw new UnauthorizedException('No active tenant membership found');
    }

    await this.roleService.syncMembershipAccess(
      membership.membershipId,
      membership.tenant.id,
    );

    await this.authRepository.updateLastLogin(user.id);

    this.recordAuthAttempt({
      email,
      success: true,
      reason: 'login',
      userId: user.id,
      tenantId: membership.tenant.id,
      context,
    });

    this.analytics.identify({
      distinctId: user.id,
      properties: {
        email: user.email,
        first_name: user.firstName,
        last_name: user.lastName,
      },
      tenantId: membership.tenant.id,
    });
    this.analytics.capture({
      distinctId: user.id,
      event: ANALYTICS_EVENTS.USER_LOGGED_IN,
      tenantId: membership.tenant.id,
      tenantSlug: membership.tenant.slug,
      tenantName: membership.tenant.name,
      properties: {
        remember_me: Boolean(input.rememberMe),
      },
    });

    return this.issueTokens(
      {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        emailVerified: user.emailVerified,
      },
      membership.tenant,
      input.rememberMe ?? false,
      context,
      membership.membershipId,
    );
  }

  async refresh(
    refreshToken: string,
    context: AuthContext,
  ): Promise<AuthResult> {
    const tokenHash = hashToken(refreshToken);
    const stored = await this.tokenRepository.findRefreshTokenByHash(tokenHash);

    if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const user = await this.authRepository.findUserById(stored.userId);
    if (!user) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    await this.tokenRepository.revokeRefreshToken(stored.id);

    const tenant = stored.tenantId
      ? await this.prisma.tenant.findFirst({
          where: { id: stored.tenantId, deletedAt: null },
        })
      : null;

    const session = await this.prisma.userSession.findFirst({
      where: { refreshTokenId: stored.id },
    });

    if (session) {
      // deleteMany avoids a hard failure when the session was already revoked
      // by a concurrent refresh/logout.
      await this.prisma.userSession.deleteMany({ where: { id: session.id } });
    }

    const membership = tenant
      ? await this.authRepository.resolveMembership(user.id, tenant.slug)
      : null;

    return this.issueTokens(
      user,
      tenant
        ? { id: tenant.id, slug: tenant.slug, name: tenant.name }
        : undefined,
      stored.expiresAt.getTime() - Date.now() > SESSION_TTL_MS / 2,
      context,
      membership?.membershipId,
    );
  }

  async logout(sessionId: string, userId: string): Promise<boolean> {
    return this.tokenRepository.revokeSession(sessionId, userId);
  }

  async logoutAll(userId: string): Promise<void> {
    await this.tokenRepository.revokeAllUserTokens(userId);
    await this.prisma.userSession.deleteMany({ where: { userId } });
  }

  async forgotPassword(
    input: ForgotPasswordInput,
  ): Promise<ForgotPasswordResult> {
    const message =
      'If an account exists for that email, a reset link has been sent.';
    const user = await this.resolveLoginUserByEmail(input.email);
    if (!user) {
      return { message };
    }

    const membership = await this.authRepository.resolveMembership(user.id);
    const tenantName = membership?.tenant.name ?? 'Your workspace';
    const appUrl = this.configService.get<string>(
      'APP_URL',
      'http://localhost:4300',
    );

    const token = generateSecureToken();
    const resetUrl = `${appUrl}/reset-password?token=${encodeURIComponent(token)}`;

    await this.tokenRepository.createPasswordResetToken({
      userId: user.id,
      tokenHash: hashToken(token),
      expiresAt: addDuration(new Date(), '1h'),
    });

    await this.emailService.sendPasswordResetEmail(
      user.email,
      token,
      tenantName,
    );

    if (this.configService.get<string>('NODE_ENV') === 'development') {
      this.logger.log(
        `[DEV] Password reset link for ${user.email}: ${resetUrl}`,
      );
    }

    return { message };
  }

  private async resolveLoginUserByEmail(email: string) {
    const normalized = email.trim().toLowerCase();
    const existing = await this.authRepository.findUserByEmail(normalized);
    if (existing) {
      return existing;
    }

    const employee = await this.prisma.hrEmployee.findFirst({
      where: {
        email: { equals: normalized, mode: 'insensitive' },
        deletedAt: null,
        status: 'active',
      },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        tenantId: true,
        userId: true,
        firstName: true,
        lastName: true,
        email: true,
      },
    });

    if (!employee?.email) {
      return null;
    }

    if (employee.userId) {
      return this.authRepository.findUserById(employee.userId);
    }

    return this.provisionLoginForEmployee({
      id: employee.id,
      tenantId: employee.tenantId,
      firstName: employee.firstName,
      lastName: employee.lastName,
      email: employee.email,
    });
  }

  private async provisionLoginForEmployee(employee: {
    id: string;
    tenantId: string;
    firstName: string;
    lastName: string;
    email: string;
  }) {
    const email = employee.email.trim().toLowerCase();
    const placeholderHash = await this.passwordService.hash(
      generateSecureToken(),
    );

    type ProvisionedLogin = { userId: string; membershipId: string };

    const provisioned = (await this.prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          email,
          passwordHash: placeholderHash,
          firstName: employee.firstName,
          lastName: employee.lastName,
        },
        select: { id: true },
      });

      const existingMembership = await tx.tenantMembership.findFirst({
        where: {
          tenantId: employee.tenantId,
          userId: createdUser.id,
          deletedAt: null,
        },
        select: { id: true },
      });

      const membership =
        existingMembership ??
        (await tx.tenantMembership.create({
          data: {
            tenantId: employee.tenantId,
            userId: createdUser.id,
            isOwner: false,
            status: 'active',
          },
          select: { id: true },
        }));

      await tx.hrEmployee.update({
        where: { id: employee.id },
        data: { userId: createdUser.id },
      });

      return { userId: createdUser.id, membershipId: membership.id };
    })) as ProvisionedLogin;

    await this.roleService.syncMembershipAccess(
      provisioned.membershipId,
      employee.tenantId,
      false,
      { grantActiveAddons: true },
    );

    return this.authRepository.findUserById(provisioned.userId);
  }

  async resetPassword(input: ResetPasswordInput): Promise<void> {
    const result = await this.tokenRepository.consumePasswordResetToken(
      hashToken(input.token),
    );

    if (!result) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    const passwordHash = await this.passwordService.hash(input.password);
    await this.authRepository.updatePassword(result.userId, passwordHash);
    await this.logoutAll(result.userId);
  }

  async changePassword(
    userId: string,
    input: ChangePasswordInput,
  ): Promise<void> {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: { id: true, passwordHash: true },
    });

    if (!user?.passwordHash) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const valid = await this.passwordService.compare(
      input.currentPassword,
      user.passwordHash,
    );

    if (!valid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const passwordHash = await this.passwordService.hash(input.newPassword);
    await this.authRepository.updatePassword(userId, passwordHash);
  }

  async verifyEmail(input: VerifyEmailInput): Promise<void> {
    const result = await this.tokenRepository.consumeEmailVerificationToken(
      hashToken(input.token),
    );

    if (!result) {
      throw new UnauthorizedException('Invalid or expired verification token');
    }

    await this.authRepository.setEmailVerified(result.userId);
  }

  async resendVerification(input: ResendVerificationInput): Promise<void> {
    const user = await this.authRepository.findUserByEmail(input.email);
    if (!user || user.emailVerified) {
      return;
    }

    await this.sendVerificationEmail(user.id, user.email);
  }

  async getMe(userId: string) {
    const user = await this.authRepository.findUserById(userId);
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const memberships = await this.prisma.tenantMembership.findMany({
      where: { userId, deletedAt: null, status: 'active' },
      include: { tenant: true },
    });

    type MembershipWithTenant = Prisma.TenantMembershipGetPayload<{
      include: { tenant: true };
    }>;

    return {
      ...user,
      tenants: memberships
        .filter((m: MembershipWithTenant) => !m.tenant.deletedAt)
        .map((m: MembershipWithTenant) => ({
          id: m.tenant.id,
          slug: m.tenant.slug,
          name: m.tenant.name,
          isOwner: m.isOwner,
        })),
    };
  }

  async getMyPermissions(membershipId: string) {
    const membership = await this.prisma.tenantMembership.findFirst({
      where: { id: membershipId, deletedAt: null, status: 'active' },
      select: { tenantId: true },
    });

    if (membership) {
      await this.roleService.syncMembershipAccess(
        membershipId,
        membership.tenantId,
      );
    }

    return this.roleService.getMembershipAuthorization(membershipId);
  }

  async listSessions(userId: string, currentSessionId: string) {
    return this.tokenRepository.listSessions(userId, currentSessionId);
  }

  async issueOAuthSession(
    userId: string,
    context: AuthContext,
  ): Promise<AuthResult> {
    const user = await this.authRepository.findUserById(userId);
    if (!user) {
      throw new UnauthorizedException('Account is not available.');
    }

    const membership = await this.authRepository.resolveMembership(userId);
    if (!membership) {
      throw new UnauthorizedException('No active tenant membership found.');
    }

    await this.roleService.syncMembershipAccess(
      membership.membershipId,
      membership.tenant.id,
    );

    await this.authRepository.updateLastLogin(userId);

    this.recordAuthAttempt({
      email: user.email,
      success: true,
      reason: 'oauth_login',
      userId: user.id,
      tenantId: membership.tenant.id,
      context,
    });

    return this.issueTokens(
      user,
      membership.tenant,
      true,
      context,
      membership.membershipId,
    );
  }

  private async issueTokens(
    user: AuthUser,
    tenant: { id: string; slug: string; name: string } | undefined,
    rememberMe: boolean,
    context: AuthContext,
    membershipId?: string,
  ): Promise<AuthResult> {
    const refreshToken = generateSecureToken();
    const refreshRecord = await this.tokenRepository.createRefreshToken({
      userId: user.id,
      tenantId: tenant?.id,
      tokenHash: hashToken(refreshToken),
      expiresAt: this.tokenService.getRefreshExpiry(rememberMe),
      ipAddress: context.ipAddress,
      deviceInfo: {
        userAgent: context.userAgent,
        deviceName: context.deviceName,
      },
    });

    const session = await this.tokenRepository.createSession({
      userId: user.id,
      tenantId: tenant?.id,
      refreshTokenId: refreshRecord.id,
      deviceName: context.deviceName,
      deviceType: context.deviceType,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
    });

    const accessToken = this.tokenService.createAccessToken({
      sub: user.id,
      email: user.email,
      sessionId: session.id,
      tenantId: tenant?.id,
      tenantSlug: tenant?.slug,
      membershipId,
    });

    return {
      user,
      tenant,
      sessionId: session.id,
      tokens: {
        accessToken,
        refreshToken,
        expiresIn: this.tokenService.getAccessExpiresInSeconds(),
      },
    };
  }

  private async resolveExistingRegistration(
    tx: Prisma.TransactionClient,
    email: string,
  ): Promise<void> {
    const existing = await tx.user.findFirst({
      where: { email, deletedAt: null },
      include: {
        memberships: { include: { roles: true } },
        sessions: true,
        refreshTokens: true,
      },
    });

    if (!existing) {
      return;
    }

    if (this.isOrphanedRegistration(existing)) {
      await this.deleteOrphanedRegistration(tx, existing.id);
      return;
    }

    throw new ConflictException(
      'This email is already registered. Please sign in instead.',
    );
  }

  private async resolveSlugConflict(
    tx: Prisma.TransactionClient,
    tenantSlug: string,
  ): Promise<void> {
    const tenant = await tx.tenant.findFirst({
      where: { slug: tenantSlug, deletedAt: null },
      include: {
        memberships: { include: { roles: true } },
      },
    });

    if (!tenant) {
      return;
    }

    if (tenant.memberships.length === 1 && tenant.memberships[0]?.isOwner) {
      const owner = await tx.user.findFirst({
        where: { id: tenant.memberships[0].userId, deletedAt: null },
        include: {
          memberships: { include: { roles: true } },
          sessions: true,
          refreshTokens: true,
        },
      });

      if (owner && this.isOrphanedRegistration(owner)) {
        await this.deleteOrphanedRegistration(tx, owner.id);
        return;
      }
    }

    throw new ConflictException('Tenant slug is already taken');
  }

  private isOrphanedRegistration(user: {
    memberships: Array<{ isOwner: boolean; roles: unknown[] }>;
    sessions: unknown[];
    refreshTokens: unknown[];
  }): boolean {
    if (user.memberships.length === 0) {
      return true;
    }

    const ownerMemberships = user.memberships.filter(
      (membership) => membership.isOwner,
    );
    if (ownerMemberships.length === 0) {
      return false;
    }

    const hasRoles = ownerMemberships.some(
      (membership) => membership.roles.length > 0,
    );
    if (!hasRoles) {
      return true;
    }

    return user.sessions.length === 0 && user.refreshTokens.length === 0;
  }

  private async deleteOrphanedRegistration(
    tx: Prisma.TransactionClient,
    userId: string,
  ): Promise<void> {
    const memberships = await tx.tenantMembership.findMany({
      where: { userId },
      select: { id: true, tenantId: true },
    });
    const tenantIds = [
      ...new Set(memberships.map((membership) => membership.tenantId)),
    ];

    await tx.userSession.deleteMany({ where: { userId } });
    await tx.refreshToken.deleteMany({ where: { userId } });
    await tx.emailVerificationToken.deleteMany({ where: { userId } });
    await tx.passwordResetToken.deleteMany({ where: { userId } });

    for (const membership of memberships) {
      await tx.userRole.deleteMany({ where: { membershipId: membership.id } });
    }

    await tx.tenantMembership.deleteMany({ where: { userId } });
    await tx.user.delete({ where: { id: userId } });

    for (const tenantId of tenantIds) {
      const remainingMembers = await tx.tenantMembership.count({
        where: { tenantId },
      });
      if (remainingMembers === 0) {
        await tx.tenant.delete({ where: { id: tenantId } });
      }
    }
  }

  private async sendVerificationEmail(
    userId: string,
    email: string,
  ): Promise<void> {
    const token = generateSecureToken();
    await this.tokenRepository.createEmailVerificationToken({
      userId,
      tokenHash: hashToken(token),
      expiresAt: addDuration(new Date(), '24h'),
    });

    const membership = await this.prisma.tenantMembership.findFirst({
      where: { userId, deletedAt: null, status: 'active' },
      include: {
        tenant: {
          select: {
            id: true,
            name: true,
            industry: { select: { name: true } },
          },
        },
        user: { select: { firstName: true, lastName: true } },
      },
      orderBy: { createdAt: 'asc' },
    });

    await this.emailService.sendVerificationEmail({
      email,
      token,
      firstName: membership?.user.firstName,
      lastName: membership?.user.lastName,
      tenantName: membership?.tenant.name ?? 'your workspace',
      tenantId: membership?.tenant.id,
      industryName: membership?.tenant.industry?.name ?? null,
    });
  }

  private async resolveIndustryName(tenantId: string): Promise<string | null> {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        industry: { select: { name: true } },
      },
    });
    return tenant?.industry?.name ?? null;
  }

  private recordAuthAttempt(input: {
    email: string;
    success: boolean;
    reason: string;
    userId?: string;
    tenantId?: string;
    context?: AuthContext;
  }): void {
    void this.prisma.authAttempt
      .create({
        data: {
          email: input.email,
          success: input.success,
          reason: input.reason,
          userId: input.userId,
          tenantId: input.tenantId,
          ipAddress: input.context?.ipAddress ?? null,
          userAgent: input.context?.userAgent ?? null,
        },
      })
      .catch(() => undefined);
  }
}
