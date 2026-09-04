import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CreatorSocialPlatform } from '@saas/constants';
import { PrismaService, Prisma } from '@saas/database';
import { sanitizeUserErrorMessage } from '@saas/types';
import { randomBytes } from 'crypto';
import { isCreatorSocialPlatform } from '../domain/social-provider.types';
import type { SocialProviderAccount } from '../domain/social-provider.types';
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
      include: groupInclude,
      orderBy: { name: 'asc' },
    });

    return groups.map(mapGroup);
  }

  async getGroup(tenantId: string, groupId: string) {
    const group = await this.prisma.creatorSocialAccountGroup.findFirst({
      where: { id: groupId, tenantId },
      include: groupInclude,
    });
    if (!group) {
      throw new NotFoundException('Account group not found.');
    }
    return mapGroup(group);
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
      include: groupInclude,
    });
    return mapGroup(group);
  }

  async updateGroup(
    tenantId: string,
    groupId: string,
    input: {
      name?: string;
      description?: string | null;
      color?: string | null;
    },
  ) {
    await this.getGroup(tenantId, groupId);

    const group = await this.prisma.creatorSocialAccountGroup.update({
      where: { id: groupId },
      data: {
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        ...(input.color !== undefined ? { color: input.color } : {}),
      },
      include: groupInclude,
    });

    return mapGroup(group);
  }

  async setGroupMembers(
    tenantId: string,
    groupId: string,
    accountIds: string[],
  ) {
    await this.getGroup(tenantId, groupId);

    const uniqueAccountIds = [...new Set(accountIds)];
    if (uniqueAccountIds.length > 0) {
      const accounts = await this.prisma.creatorSocialAccount.findMany({
        where: {
          tenantId,
          deletedAt: null,
          id: { in: uniqueAccountIds },
        },
        select: { id: true },
      });

      if (accounts.length !== uniqueAccountIds.length) {
        throw new BadRequestException(
          'One or more selected accounts are invalid.',
        );
      }
    }

    await this.prisma.$transaction([
      this.prisma.creatorSocialAccountGroupMember.deleteMany({
        where: { groupId },
      }),
      ...(uniqueAccountIds.length > 0
        ? [
            this.prisma.creatorSocialAccountGroupMember.createMany({
              data: uniqueAccountIds.map((accountId) => ({
                groupId,
                accountId,
              })),
            }),
          ]
        : []),
    ]);

    return this.getGroup(tenantId, groupId);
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
        deletedAt: new Date(),
        accessTokenEnc: null,
        refreshTokenEnc: null,
        healthScore: 0,
        healthMessage: 'Disconnected',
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
    options?: { accountId?: string },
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

    let reconnectExternalAccountId: string | undefined;
    if (options?.accountId) {
      const existing = await this.prisma.creatorSocialAccount.findFirst({
        where: {
          id: options.accountId,
          tenantId,
          platform: platformRaw,
          deletedAt: null,
        },
        select: { id: true, externalAccountId: true },
      });
      if (!existing) {
        throw new BadRequestException(
          'Account to reconnect was not found for this platform.',
        );
      }
      reconnectExternalAccountId = existing.externalAccountId;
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
        metadata: {
          ...(options?.accountId
            ? {
                reconnectAccountId: options.accountId,
                reconnectExternalAccountId,
              }
            : {}),
        } as Prisma.InputJsonValue,
      },
    });

    await this.audit.log({
      tenantId,
      membershipId,
      action: 'oauth_started',
      resourceType: 'creator_social_account',
      details: {
        platform: platformRaw,
        ...(options?.accountId ? { accountId: options.accountId } : {}),
      },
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
    const stateMeta =
      oauthState.metadata &&
      typeof oauthState.metadata === 'object' &&
      !Array.isArray(oauthState.metadata)
        ? (oauthState.metadata as Record<string, unknown>)
        : {};
    const reconnectExternalAccountId =
      typeof stateMeta['reconnectExternalAccountId'] === 'string'
        ? stateMeta['reconnectExternalAccountId']
        : undefined;

    try {
      const tokenResult = await provider.exchangeCode(code, redirectUri);
      let providerAccounts =
        tokenResult.accounts && tokenResult.accounts.length > 0
          ? tokenResult.accounts
          : [tokenResult.account];

      if (reconnectExternalAccountId) {
        const preferred = providerAccounts.find(
          (account) => account.externalAccountId === reconnectExternalAccountId,
        );
        if (!preferred) {
          throw new BadRequestException(
            'The Page you are reconnecting was not returned by Meta. In Facebook Login, grant access to that Page (and pages_manage_posts), then try again.',
          );
        }
        providerAccounts = [
          preferred,
          ...providerAccounts.filter(
            (account) =>
              account.externalAccountId !== reconnectExternalAccountId,
          ),
        ];
      }

      const previouslyConnected =
        await this.prisma.creatorSocialAccount.findMany({
          where: {
            tenantId,
            platform: oauthState.platform,
            deletedAt: null,
            status: 'connected',
          },
          select: { externalAccountId: true },
        });
      const previouslyConnectedIds = new Set(
        previouslyConnected.map((row) => row.externalAccountId),
      );

      const upserted = await this.upsertProviderAccounts({
        tenantId,
        membershipId,
        platform: oauthState.platform,
        providerAccounts,
        accessToken: tokenResult.accessToken,
        refreshToken: tokenResult.refreshToken,
        expiresAt: tokenResult.expiresAt,
        scopes: tokenResult.scopes,
      });

      await this.prisma.creatorOAuthState.delete({
        where: { id: oauthState.id },
      });

      const primary =
        upserted.find(
          (account) =>
            account.externalAccountId ===
            (reconnectExternalAccountId ??
              tokenResult.account.externalAccountId),
        ) ?? upserted[0];

      const newlyConnectedCount = upserted.filter(
        (account) => !previouslyConnectedIds.has(account.externalAccountId),
      ).length;

      await this.audit.log({
        tenantId,
        membershipId,
        action: 'oauth_completed',
        resourceType: 'creator_social_account',
        resourceId: primary?.id,
        details: {
          platform: oauthState.platform,
          accountCount: upserted.length,
          newlyConnectedCount,
        },
      });

      return {
        ...mapAccount(primary!),
        accountCount: upserted.length,
        newlyConnectedCount,
        accounts: upserted.map(mapAccount),
        warning:
          !reconnectExternalAccountId &&
          previouslyConnectedIds.size > 0 &&
          newlyConnectedCount === 0
            ? 'Meta only returned Pages you already connected. In the Facebook dialog, click Edit settings and select every additional Page, then try again.'
            : undefined,
      };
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
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException(
        sanitizeUserErrorMessage(
          error instanceof Error ? error.message : undefined,
          {
            fallback: 'Connection failed. Please try connecting again.',
          },
        ),
      );
    }
  }

  /**
   * Re-pull publishable accounts from a provider using an already-stored token.
   * Fixes cases where Meta granted multiple Pages but only the first was saved.
   */
  async syncPlatformAccounts(
    tenantId: string,
    membershipId: string,
    platformRaw: string,
  ) {
    if (!isCreatorSocialPlatform(platformRaw)) {
      throw new BadRequestException('Unsupported social platform.');
    }

    const provider = this.providers.get(platformRaw);
    if (!provider.listAccountsFromToken) {
      throw new BadRequestException(
        `${provider.label} does not support syncing additional accounts from an existing connection.`,
      );
    }

    const seed = await this.prisma.creatorSocialAccount.findFirst({
      where: {
        tenantId,
        platform: platformRaw,
        deletedAt: null,
        status: 'connected',
        accessTokenEnc: { not: null },
      },
      orderBy: { updatedAt: 'desc' },
    });

    if (!seed?.accessTokenEnc) {
      throw new BadRequestException(
        `Connect ${provider.label} first, then sync Pages.`,
      );
    }

    const accessToken = this.tokenCrypto.decrypt(seed.accessTokenEnc);
    const providerAccounts = await provider.listAccountsFromToken(accessToken);
    if (providerAccounts.length === 0) {
      throw new BadRequestException(
        'No Pages were returned by Meta. Reconnect Facebook and select every Page in Edit settings.',
      );
    }

    const previouslyConnected = await this.prisma.creatorSocialAccount.findMany(
      {
        where: {
          tenantId,
          platform: platformRaw,
          deletedAt: null,
          status: 'connected',
        },
        select: { externalAccountId: true },
      },
    );
    const previouslyConnectedIds = new Set(
      previouslyConnected.map((row) => row.externalAccountId),
    );

    const upserted = await this.upsertProviderAccounts({
      tenantId,
      membershipId,
      platform: platformRaw,
      providerAccounts,
      accessToken,
      refreshToken: seed.refreshTokenEnc
        ? this.tokenCrypto.decrypt(seed.refreshTokenEnc)
        : undefined,
      expiresAt: seed.tokenExpiresAt ?? undefined,
      scopes: Array.isArray(seed.scopes)
        ? seed.scopes.filter(
            (scope): scope is string => typeof scope === 'string',
          )
        : [],
    });

    const newlyConnectedCount = upserted.filter(
      (account) => !previouslyConnectedIds.has(account.externalAccountId),
    ).length;

    await this.audit.log({
      tenantId,
      membershipId,
      action: 'oauth_completed',
      resourceType: 'creator_social_account',
      resourceId: upserted[0]?.id,
      details: {
        platform: platformRaw,
        accountCount: upserted.length,
        newlyConnectedCount,
        source: 'sync',
      },
    });

    return {
      accountCount: upserted.length,
      newlyConnectedCount,
      accounts: upserted.map(mapAccount),
      warning:
        newlyConnectedCount === 0
          ? 'No new Pages were found. Reconnect Facebook, click Edit settings in the Meta dialog, and select every Page you want.'
          : undefined,
    };
  }

  private async upsertProviderAccounts(input: {
    tenantId: string;
    membershipId: string;
    platform: CreatorSocialPlatform;
    providerAccounts: SocialProviderAccount[];
    accessToken: string;
    refreshToken?: string;
    expiresAt?: Date;
    scopes: string[];
  }) {
    const upserted = [];
    for (const providerAccount of input.providerAccounts) {
      const account = await this.prisma.creatorSocialAccount.upsert({
        where: {
          tenantId_platform_externalAccountId: {
            tenantId: input.tenantId,
            platform: input.platform,
            externalAccountId: providerAccount.externalAccountId,
          },
        },
        create: {
          tenantId: input.tenantId,
          platform: input.platform,
          externalAccountId: providerAccount.externalAccountId,
          username: providerAccount.username,
          displayName: providerAccount.displayName,
          profileImageUrl: providerAccount.profileImageUrl,
          status: 'connected',
          healthScore: 100,
          healthMessage: 'Connected successfully',
          accessTokenEnc: this.tokenCrypto.encrypt(input.accessToken),
          refreshTokenEnc: input.refreshToken
            ? this.tokenCrypto.encrypt(input.refreshToken)
            : null,
          tokenExpiresAt: input.expiresAt,
          scopes: input.scopes,
          metadata: (providerAccount.metadata ?? {}) as Prisma.InputJsonValue,
          connectedByMembershipId: input.membershipId,
          connectedAt: new Date(),
          lastSyncedAt: new Date(),
        },
        update: {
          username: providerAccount.username,
          displayName: providerAccount.displayName,
          profileImageUrl: providerAccount.profileImageUrl,
          status: 'connected',
          healthScore: 100,
          healthMessage: 'Connected successfully',
          accessTokenEnc: this.tokenCrypto.encrypt(input.accessToken),
          refreshTokenEnc: input.refreshToken
            ? this.tokenCrypto.encrypt(input.refreshToken)
            : null,
          tokenExpiresAt: input.expiresAt,
          scopes: input.scopes,
          metadata: (providerAccount.metadata ?? {}) as Prisma.InputJsonValue,
          connectedByMembershipId: input.membershipId,
          connectedAt: new Date(),
          lastSyncedAt: new Date(),
          disconnectedAt: null,
          deletedAt: null,
        },
      });
      upserted.push(account);
    }
    return upserted;
  }

  async getAccountHealth(tenantId: string) {
    const accounts = await this.prisma.creatorSocialAccount.findMany({
      where: { tenantId, deletedAt: null },
    });

    return accounts.map((account) => {
      const score =
        account.healthScore ??
        (account.status === 'connected'
          ? 100
          : account.status === 'expired'
            ? 20
            : account.status === 'error'
              ? 10
              : 0);

      const defaultMessage =
        account.status === 'connected'
          ? 'Account is healthy'
          : account.status === 'expired'
            ? 'Connection expired. Reconnect this account.'
            : account.status === 'error'
              ? 'Account is restricted or missing permissions. Resolve the issue, then reconnect.'
              : account.status === 'disconnected'
                ? 'Account is disconnected'
                : 'Reconnect this account';

      return {
        id: account.id,
        platform: account.platform,
        displayName: account.displayName ?? account.username,
        status: account.status,
        healthScore: score,
        healthMessage: account.healthMessage ?? defaultMessage,
        tokenExpiresAt: account.tokenExpiresAt,
      };
    });
  }
}

const groupInclude = {
  members: {
    include: {
      account: true,
    },
  },
} as const;

function mapGroup(group: {
  id: string;
  name: string;
  description: string | null;
  color: string | null;
  members: Array<{
    account: Parameters<typeof mapAccount>[0];
  }>;
}) {
  return {
    id: group.id,
    name: group.name,
    description: group.description,
    color: group.color,
    accounts: group.members.map((member) => mapAccount(member.account)),
  };
}
