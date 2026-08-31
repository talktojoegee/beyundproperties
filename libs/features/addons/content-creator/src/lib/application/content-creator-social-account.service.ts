import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CreatorSocialPlatform } from '@saas/constants';
import { PrismaService, Prisma } from '@saas/database';
import { randomBytes } from 'crypto';
import { isCreatorSocialPlatform } from '../domain/social-provider.types';
import {
  CreatorTokenCryptoService,
  SocialProviderRegistry,
} from '../infrastructure/social-provider.registry';
import { ContentCreatorAuditService } from './content-creator-audit.service';

function mapAccount(account: {
  id: string;
  platform: CreatorSocialPlatform;
  username: string | null;
  displayName: string | null;
  profileImageUrl: string | null;
  status: string;
  healthScore: number | null;
  healthMessage: string | null;
  connectedAt: Date | null;
  lastSyncedAt: Date | null;
  scopes: unknown;
}) {
  return {
    id: account.id,
    platform: account.platform,
    username: account.username,
    displayName: account.displayName,
    profileImageUrl: account.profileImageUrl,
    status: account.status,
    healthScore: account.healthScore,
    healthMessage: account.healthMessage,
    connectedAt: account.connectedAt,
    lastSyncedAt: account.lastSyncedAt,
    scopes: account.scopes,
  };
}

@Injectable()
export class ContentCreatorSocialAccountService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly providers: SocialProviderRegistry,
    private readonly tokenCrypto: CreatorTokenCryptoService,
    private readonly audit: ContentCreatorAuditService,
    private readonly config: ConfigService,
  ) {}

  listProviders() {
    return this.providers.list();
  }

  async listAccounts(tenantId: string) {
    const accounts = await this.prisma.creatorSocialAccount.findMany({
      where: { tenantId, deletedAt: null },
      orderBy: [{ platform: 'asc' }, { displayName: 'asc' }],
    });
    return accounts.map(mapAccount);
  }

  async listGroups(tenantId: string) {
    const groups = await this.prisma.creatorSocialAccountGroup.findMany({
      where: { tenantId },
      include: {
        members: {
          include: {
            account: true,
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    return groups.map((group) => ({
      id: group.id,
      name: group.name,
      description: group.description,
      color: group.color,
      accounts: group.members.map((member) => mapAccount(member.account)),
    }));
  }

  async createGroup(
    tenantId: string,
    input: {
      name: string;
      description?: string;
      color?: string;
      accountIds?: string[];
    },
  ) {
    const group = await this.prisma.creatorSocialAccountGroup.create({
      data: {
        tenantId,
        name: input.name.trim(),
        description: input.description,
        color: input.color,
        members: input.accountIds?.length
          ? {
              create: input.accountIds.map((accountId) => ({ accountId })),
            }
          : undefined,
      },
    });
    return group;
  }

  async disconnectAccount(
    tenantId: string,
    accountId: string,
    membershipId?: string,
  ) {
    const account = await this.prisma.creatorSocialAccount.findFirst({
      where: { id: accountId, tenantId, deletedAt: null },
    });
    if (!account) {
      throw new NotFoundException('Social account not found.');
    }

    await this.prisma.creatorSocialAccount.update({
      where: { id: accountId },
      data: {
        status: 'disconnected',
        disconnectedAt: new Date(),
        accessTokenEnc: null,
        refreshTokenEnc: null,
      },
    });

    await this.audit.log({
      tenantId,
      membershipId,
      action: 'account_disconnected',
      resourceType: 'creator_social_account',
      resourceId: accountId,
    });

    return { success: true };
  }

  getOAuthRedirectUri(): string {
    const appUrl =
      this.config.get<string>('APP_URL') ?? 'http://localhost:4300';
    return `${appUrl}/dashboard/content-creator/social-accounts/oauth/callback`;
  }

  async startOAuth(
    tenantId: string,
    membershipId: string,
    platformRaw: string,
  ) {
    if (!isCreatorSocialPlatform(platformRaw)) {
      throw new BadRequestException('Unsupported social platform.');
    }

    const provider = this.providers.get(platformRaw);
    const status = provider.getConfigStatus();
    if (!status.configured) {
      throw new BadRequestException(
        `${provider.label} is not configured. Required environment variables: ${status.missingEnvVars.join(', ')}`,
      );
    }

    const stateNonce = randomBytes(24).toString('hex');
    const redirectUri = this.getOAuthRedirectUri();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await this.prisma.creatorOAuthState.create({
      data: {
        tenantId,
        membershipId,
        platform: platformRaw,
        stateNonce,
        redirectUri,
        expiresAt,
      },
    });

    await this.audit.log({
      tenantId,
      membershipId,
      action: 'oauth_started',
      resourceType: 'creator_social_account',
      details: { platform: platformRaw },
    });

    return {
      authorizationUrl: provider.getAuthorizationUrl(stateNonce, redirectUri),
      platform: platformRaw,
    };
  }

  async completeOAuth(
    tenantId: string,
    membershipId: string,
    code: string,
    state: string,
  ) {
    const oauthState = await this.prisma.creatorOAuthState.findUnique({
      where: { stateNonce: state },
    });

    if (!oauthState || oauthState.tenantId !== tenantId) {
      throw new BadRequestException('Invalid OAuth state.');
    }
    if (oauthState.expiresAt.getTime() < Date.now()) {
      throw new BadRequestException('OAuth session expired. Please try again.');
    }

    const provider = this.providers.get(oauthState.platform);
    const redirectUri = oauthState.redirectUri ?? this.getOAuthRedirectUri();

    try {
      const tokenResult = await provider.exchangeCode(code, redirectUri);
      const account = await this.prisma.creatorSocialAccount.upsert({
        where: {
          tenantId_platform_externalAccountId: {
            tenantId,
            platform: oauthState.platform,
            externalAccountId: tokenResult.account.externalAccountId,
          },
        },
        create: {
          tenantId,
          platform: oauthState.platform,
          externalAccountId: tokenResult.account.externalAccountId,
          username: tokenResult.account.username,
          displayName: tokenResult.account.displayName,
          profileImageUrl: tokenResult.account.profileImageUrl,
          status: 'connected',
          healthScore: 100,
          healthMessage: 'Connected successfully',
          accessTokenEnc: this.tokenCrypto.encrypt(tokenResult.accessToken),
          refreshTokenEnc: tokenResult.refreshToken
            ? this.tokenCrypto.encrypt(tokenResult.refreshToken)
            : null,
          tokenExpiresAt: tokenResult.expiresAt,
          scopes: tokenResult.scopes,
          metadata: (tokenResult.account.metadata ??
            {}) as Prisma.InputJsonValue,
          connectedByMembershipId: membershipId,
          connectedAt: new Date(),
          lastSyncedAt: new Date(),
        },
        update: {
          username: tokenResult.account.username,
          displayName: tokenResult.account.displayName,
          profileImageUrl: tokenResult.account.profileImageUrl,
          status: 'connected',
          healthScore: 100,
          healthMessage: 'Connected successfully',
          accessTokenEnc: this.tokenCrypto.encrypt(tokenResult.accessToken),
          refreshTokenEnc: tokenResult.refreshToken
            ? this.tokenCrypto.encrypt(tokenResult.refreshToken)
            : null,
          tokenExpiresAt: tokenResult.expiresAt,
          scopes: tokenResult.scopes,
          metadata: (tokenResult.account.metadata ??
            {}) as Prisma.InputJsonValue,
          connectedByMembershipId: membershipId,
          connectedAt: new Date(),
          lastSyncedAt: new Date(),
          disconnectedAt: null,
          deletedAt: null,
        },
      });

      await this.prisma.creatorOAuthState.delete({
        where: { id: oauthState.id },
      });

      await this.audit.log({
        tenantId,
        membershipId,
        action: 'oauth_completed',
        resourceType: 'creator_social_account',
        resourceId: account.id,
        details: { platform: oauthState.platform },
      });

      return mapAccount(account);
    } catch (error) {
      await this.audit.log({
        tenantId,
        membershipId,
        action: 'oauth_failed',
        resourceType: 'creator_social_account',
        details: {
          platform: oauthState.platform,
          message: error instanceof Error ? error.message : 'OAuth failed',
        },
      });
      throw new BadRequestException(
        error instanceof Error ? error.message : 'OAuth connection failed.',
      );
    }
  }

  async getAccountHealth(tenantId: string) {
    const accounts = await this.prisma.creatorSocialAccount.findMany({
      where: { tenantId, deletedAt: null },
    });

    return accounts.map((account) => ({
      id: account.id,
      platform: account.platform,
      displayName: account.displayName ?? account.username,
      status: account.status,
      healthScore:
        account.healthScore ?? (account.status === 'connected' ? 100 : 0),
      healthMessage:
        account.healthMessage ??
        (account.status === 'connected'
          ? 'Account is healthy'
          : 'Reconnect this account'),
      tokenExpiresAt: account.tokenExpiresAt,
    }));
  }
}
