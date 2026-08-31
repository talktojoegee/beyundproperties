import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from 'crypto';
import {
  CreatorPlatformCapabilities,
  CreatorSocialPlatform,
  CREATOR_PLATFORM_CAPABILITIES,
  CREATOR_PLATFORM_LABELS,
} from '@saas/constants';
import {
  ISocialProvider,
  SocialOAuthStartResult,
  SocialOAuthTokenResult,
  SocialProviderAccount,
  SocialProviderConfigStatus,
  SocialPublishPayload,
  SocialPublishResult,
  SocialEngagementItem,
  SocialEngagementReplyResult,
} from '../domain/social-provider.types';

abstract class BaseSocialProvider implements ISocialProvider {
  abstract readonly platform: CreatorSocialPlatform;
  abstract readonly envKeys: string[];

  get label(): string {
    return CREATOR_PLATFORM_LABELS[this.platform];
  }

  get capabilities(): CreatorPlatformCapabilities {
    return CREATOR_PLATFORM_CAPABILITIES[this.platform];
  }

  constructor(protected readonly config: ConfigService) {}

  getConfigStatus(): SocialProviderConfigStatus {
    const missingEnvVars = this.envKeys.filter(
      (key) => !this.config.get<string>(key)?.trim(),
    );
    return {
      configured: missingEnvVars.length === 0,
      missingEnvVars,
    };
  }

  protected requireConfigured(): void {
    const status = this.getConfigStatus();
    if (!status.configured) {
      throw new Error(
        `${this.label} is not configured. Set: ${status.missingEnvVars.join(', ')}`,
      );
    }
  }

  abstract getAuthorizationUrl(state: string, redirectUri: string): string;
  abstract exchangeCode(
    code: string,
    redirectUri: string,
  ): Promise<SocialOAuthTokenResult>;
  abstract refreshAccessToken(
    refreshToken: string,
  ): Promise<SocialOAuthTokenResult>;
  abstract verifyConnection(
    accessToken: string,
  ): Promise<SocialProviderAccount>;
}

@Injectable()
export class FacebookSocialProvider extends BaseSocialProvider {
  readonly platform = 'facebook' as const;
  readonly envKeys = ['CREATOR_FACEBOOK_APP_ID', 'CREATOR_FACEBOOK_APP_SECRET'];

  getAuthorizationUrl(state: string, redirectUri: string): string {
    this.requireConfigured();
    const clientId = this.config.get<string>('CREATOR_FACEBOOK_APP_ID')!;
    const scopes = [
      'pages_show_list',
      'pages_read_engagement',
      'pages_manage_engagement',
      'pages_manage_posts',
    ];
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      state,
      scope: scopes.join(','),
      response_type: 'code',
    });
    return `https://www.facebook.com/v21.0/dialog/oauth?${params.toString()}`;
  }

  async exchangeCode(
    code: string,
    redirectUri: string,
  ): Promise<SocialOAuthTokenResult> {
    this.requireConfigured();
    const clientId = this.config.get<string>('CREATOR_FACEBOOK_APP_ID')!;
    const clientSecret = this.config.get<string>(
      'CREATOR_FACEBOOK_APP_SECRET',
    )!;
    const tokenUrl = new URL(
      'https://graph.facebook.com/v21.0/oauth/access_token',
    );
    tokenUrl.searchParams.set('client_id', clientId);
    tokenUrl.searchParams.set('client_secret', clientSecret);
    tokenUrl.searchParams.set('redirect_uri', redirectUri);
    tokenUrl.searchParams.set('code', code);

    const response = await fetch(tokenUrl);
    if (!response.ok) {
      throw new Error('Facebook token exchange failed.');
    }
    const data = (await response.json()) as {
      access_token: string;
      expires_in?: number;
    };

    const account = await this.verifyConnection(data.access_token);
    return {
      accessToken: data.access_token,
      expiresAt: data.expires_in
        ? new Date(Date.now() + data.expires_in * 1000)
        : undefined,
      scopes: ['pages_show_list', 'pages_manage_posts'],
      account,
    };
  }

  async refreshAccessToken(): Promise<SocialOAuthTokenResult> {
    throw new Error('Facebook long-lived token refresh is handled separately.');
  }

  async verifyConnection(accessToken: string): Promise<SocialProviderAccount> {
    const response = await fetch(
      `https://graph.facebook.com/v21.0/me/accounts?access_token=${encodeURIComponent(accessToken)}`,
    );
    if (!response.ok) {
      throw new Error('Unable to verify Facebook connection.');
    }
    const data = (await response.json()) as {
      data?: Array<{
        id: string;
        name: string;
        access_token?: string;
      }>;
    };
    const page = data.data?.[0];
    if (!page) {
      throw new Error('No Facebook Pages found for this account.');
    }
    return {
      externalAccountId: page.id,
      displayName: page.name,
      metadata: { pageAccessToken: page.access_token },
    };
  }

  async publishPost(
    accessToken: string,
    externalAccountId: string,
    payload: SocialPublishPayload,
    accountMetadata?: Record<string, unknown>,
  ): Promise<SocialPublishResult> {
    this.requireConfigured();
    const pageToken =
      (accountMetadata?.['pageAccessToken'] as string | undefined) ??
      accessToken;
    const hashtagText = payload.hashtags?.length
      ? payload.hashtags.map((tag) => `#${tag.replace(/^#/, '')}`).join(' ')
      : '';
    const message = [payload.hook, payload.caption, hashtagText]
      .filter(Boolean)
      .join('\n\n');

    if (!message.trim()) {
      throw new Error('Post caption is empty.');
    }

    const response = await fetch(
      `https://graph.facebook.com/v21.0/${externalAccountId}/feed`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          access_token: pageToken,
        }),
      },
    );

    const data = (await response.json()) as {
      id?: string;
      error?: { message?: string; code?: number };
    };

    if (!response.ok || !data.id) {
      const providerMessage =
        data.error?.message ?? 'Facebook publishing failed.';
      if (data.error?.code === 190) {
        throw new Error(
          'Facebook connection expired. Please reconnect your account.',
        );
      }
      throw new Error(providerMessage);
    }

    return {
      externalPostId: data.id,
      publishedUrl: `https://facebook.com/${data.id}`,
    };
  }

  async fetchEngagement(
    accessToken: string,
    _externalAccountId: string,
    options: { externalPostIds: string[]; since?: Date },
    accountMetadata?: Record<string, unknown>,
  ): Promise<SocialEngagementItem[]> {
    this.requireConfigured();
    const pageToken =
      (accountMetadata?.['pageAccessToken'] as string | undefined) ??
      accessToken;
    const items: SocialEngagementItem[] = [];

    for (const postId of options.externalPostIds) {
      const url = new URL(
        `https://graph.facebook.com/v21.0/${postId}/comments`,
      );
      url.searchParams.set(
        'fields',
        'id,message,from,created_time,comments{id,message,from,created_time}',
      );
      url.searchParams.set('access_token', pageToken);
      url.searchParams.set('limit', '50');
      if (options.since) {
        url.searchParams.set(
          'since',
          String(Math.floor(options.since.getTime() / 1000)),
        );
      }

      const response = await fetch(url);
      if (!response.ok) {
        continue;
      }

      const data = (await response.json()) as {
        data?: Array<FacebookCommentNode>;
      };

      for (const comment of data.data ?? []) {
        items.push(...this.mapFacebookComment(comment, postId));
      }
    }

    return items;
  }

  async replyToEngagement(
    accessToken: string,
    _externalAccountId: string,
    externalEngagementId: string,
    message: string,
    accountMetadata?: Record<string, unknown>,
  ): Promise<SocialEngagementReplyResult> {
    this.requireConfigured();
    const pageToken =
      (accountMetadata?.['pageAccessToken'] as string | undefined) ??
      accessToken;

    const response = await fetch(
      `https://graph.facebook.com/v21.0/${externalEngagementId}/comments`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, access_token: pageToken }),
      },
    );

    const data = (await response.json()) as {
      id?: string;
      error?: { message?: string };
    };

    if (!response.ok || !data.id) {
      throw new Error(data.error?.message ?? 'Failed to reply on Facebook.');
    }

    return { externalReplyId: data.id };
  }

  private mapFacebookComment(
    comment: FacebookCommentNode,
    externalPostId: string,
    parentExternalId?: string,
  ): SocialEngagementItem[] {
    const mapped: SocialEngagementItem[] = [
      {
        externalId: comment.id,
        type: parentExternalId ? 'reply' : 'comment',
        message: comment.message ?? '',
        authorName: comment.from?.name,
        authorExternalId: comment.from?.id,
        externalPostId,
        parentExternalId,
        externalCreatedAt: new Date(comment.created_time ?? Date.now()),
        metadata: { provider: 'facebook' },
      },
    ];

    for (const child of comment.comments?.data ?? []) {
      mapped.push(
        ...this.mapFacebookComment(child, externalPostId, comment.id),
      );
    }

    return mapped;
  }
}

type FacebookCommentNode = {
  id: string;
  message?: string;
  created_time?: string;
  from?: { id?: string; name?: string };
  comments?: { data?: FacebookCommentNode[] };
};

function createStubProvider(
  platform: CreatorSocialPlatform,
  envKeys: string[],
  config: ConfigService,
): ISocialProvider {
  return {
    platform,
    label: CREATOR_PLATFORM_LABELS[platform],
    capabilities: CREATOR_PLATFORM_CAPABILITIES[platform],
    getConfigStatus(): SocialProviderConfigStatus {
      const missingEnvVars = envKeys.filter(
        (key) => !config.get<string>(key)?.trim(),
      );
      return { configured: missingEnvVars.length === 0, missingEnvVars };
    },
    getAuthorizationUrl(): string {
      throw new Error(
        `${CREATOR_PLATFORM_LABELS[platform]} OAuth is not configured yet.`,
      );
    },
    async exchangeCode(): Promise<SocialOAuthTokenResult> {
      throw new Error(
        `${CREATOR_PLATFORM_LABELS[platform]} OAuth is not configured yet.`,
      );
    },
    async refreshAccessToken(): Promise<SocialOAuthTokenResult> {
      throw new Error(
        `${CREATOR_PLATFORM_LABELS[platform]} token refresh is not configured yet.`,
      );
    },
    async verifyConnection(): Promise<SocialProviderAccount> {
      throw new Error(
        `${CREATOR_PLATFORM_LABELS[platform]} connection verification is not configured yet.`,
      );
    },
    async publishPost(): Promise<SocialPublishResult> {
      throw new Error(
        `${CREATOR_PLATFORM_LABELS[platform]} publishing is not configured yet.`,
      );
    },
  };
}

@Injectable()
export class SocialProviderRegistry {
  private readonly providers: Map<CreatorSocialPlatform, ISocialProvider>;

  constructor(config: ConfigService, facebook: FacebookSocialProvider) {
    this.providers = new Map<CreatorSocialPlatform, ISocialProvider>([
      ['facebook', facebook],
      [
        'instagram',
        createStubProvider(
          'instagram',
          ['CREATOR_INSTAGRAM_APP_ID', 'CREATOR_INSTAGRAM_APP_SECRET'],
          config,
        ),
      ],
      [
        'linkedin',
        createStubProvider(
          'linkedin',
          ['CREATOR_LINKEDIN_CLIENT_ID', 'CREATOR_LINKEDIN_CLIENT_SECRET'],
          config,
        ),
      ],
      [
        'x',
        createStubProvider(
          'x',
          ['CREATOR_X_CLIENT_ID', 'CREATOR_X_CLIENT_SECRET'],
          config,
        ),
      ],
      [
        'tiktok',
        createStubProvider(
          'tiktok',
          ['CREATOR_TIKTOK_CLIENT_KEY', 'CREATOR_TIKTOK_CLIENT_SECRET'],
          config,
        ),
      ],
      [
        'youtube',
        createStubProvider(
          'youtube',
          ['CREATOR_YOUTUBE_CLIENT_ID', 'CREATOR_YOUTUBE_CLIENT_SECRET'],
          config,
        ),
      ],
      [
        'threads',
        createStubProvider(
          'threads',
          ['CREATOR_THREADS_APP_ID', 'CREATOR_THREADS_APP_SECRET'],
          config,
        ),
      ],
      [
        'pinterest',
        createStubProvider(
          'pinterest',
          ['CREATOR_PINTEREST_APP_ID', 'CREATOR_PINTEREST_APP_SECRET'],
          config,
        ),
      ],
      [
        'bluesky',
        createStubProvider('bluesky', ['CREATOR_BLUESKY_SERVICE_URL'], config),
      ],
    ]);
  }

  get(platform: CreatorSocialPlatform): ISocialProvider {
    const provider = this.providers.get(platform);
    if (!provider) {
      throw new Error(`Unsupported platform: ${platform}`);
    }
    return provider;
  }

  list(): Array<{
    platform: CreatorSocialPlatform;
    label: string;
    capabilities: CreatorPlatformCapabilities;
    configured: boolean;
    missingEnvVars: string[];
  }> {
    return [...this.providers.entries()].map(([platform, provider]) => {
      const status = provider.getConfigStatus();
      return {
        platform,
        label: provider.label,
        capabilities: provider.capabilities,
        configured: status.configured,
        missingEnvVars: status.missingEnvVars,
      };
    });
  }
}

@Injectable()
export class CreatorTokenCryptoService {
  constructor(private readonly config: ConfigService) {}

  encrypt(plaintext: string): string {
    const key = this.deriveKey();
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    const encrypted = Buffer.concat([
      cipher.update(plaintext, 'utf8'),
      cipher.final(),
    ]);
    const tag = cipher.getAuthTag();
    return Buffer.concat([iv, tag, encrypted]).toString('base64');
  }

  decrypt(payload: string): string {
    const key = this.deriveKey();
    const buffer = Buffer.from(payload, 'base64');
    const iv = buffer.subarray(0, 12);
    const tag = buffer.subarray(12, 28);
    const encrypted = buffer.subarray(28);
    const decipher = createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]).toString('utf8');
  }

  private deriveKey(): Buffer {
    const secret =
      this.config.get<string>('CREATOR_TOKEN_ENCRYPTION_KEY') ??
      this.config.get<string>('JWT_ACCESS_SECRET') ??
      'development-only-secret-key-32chars!!';
    return createHash('sha256').update(secret).digest();
  }
}

export type { SocialOAuthStartResult };
