import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { platformEnvRuntime } from '@saas/config';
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
  DEFAULT_CREATOR_INSTAGRAM_OAUTH_SCOPES,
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
  SocialPostInsights,
} from '../domain/social-provider.types';

function readEnv(
  config: ConfigService | undefined,
  key: string,
): string | undefined {
  const fromRuntime = platformEnvRuntime.get(key);
  if (fromRuntime) {
    return fromRuntime;
  }

  const fromConfig = config?.get<string>(key);
  if (typeof fromConfig === 'string' && fromConfig.trim()) {
    return fromConfig.trim();
  }

  const fromProcess = process.env[key];
  if (typeof fromProcess === 'string' && fromProcess.trim()) {
    return fromProcess.trim();
  }

  return undefined;
}

function parseOAuthScopes(
  config: ConfigService | undefined,
  envKey: string,
  defaults: string[],
): string[] {
  const custom = readEnv(config, envKey);
  if (!custom?.trim()) {
    return defaults;
  }

  const parsed = custom
    .split(/[,\s]+/)
    .map((scope) => scope.trim())
    .filter(Boolean);

  return parsed.length > 0 ? parsed : defaults;
}

// LinkedIn retires versions ~12 months after release. Product "202401" in the
// developer portal is NOT the LinkedIn-Version header — use YYYYMM (e.g. 202607).
const DEFAULT_LINKEDIN_API_VERSION = '202607';

function normalizeLinkedInApiVersion(raw: string | undefined): string {
  if (!raw?.trim()) {
    return DEFAULT_LINKEDIN_API_VERSION;
  }

  const trimmed = raw.trim();

  // Accept YYYYMMDD and normalize to YYYYMM.
  if (/^\d{8}$/.test(trimmed)) {
    return trimmed.slice(0, 6);
  }

  // Accept YYYYMM or YYYYMM.patch (e.g. 202508.02).
  if (/^\d{6}(\.\d+)?$/.test(trimmed)) {
    const version = trimmed.slice(0, 6);
    // Retired headers (e.g. 202401 → "20240101 is not active") — use current default.
    if (version < '202601') {
      return DEFAULT_LINKEDIN_API_VERSION;
    }
    return version;
  }

  return DEFAULT_LINKEDIN_API_VERSION;
}

function linkedInApiVersion(config: ConfigService | undefined): string {
  return normalizeLinkedInApiVersion(
    readEnv(config, 'CREATOR_LINKEDIN_API_VERSION'),
  );
}

function linkedInRestHeaders(
  accessToken: string,
  config?: ConfigService,
): Record<string, string> {
  return {
    Authorization: `Bearer ${accessToken}`,
    'LinkedIn-Version': linkedInApiVersion(config),
    'X-Restli-Protocol-Version': '2.0.0',
    'Content-Type': 'application/json',
  };
}

function buildSocialPostMessage(payload: SocialPublishPayload): string {
  const hashtagText = payload.hashtags?.length
    ? payload.hashtags.map((tag) => `#${tag.replace(/^#/, '')}`).join(' ')
    : '';
  return [payload.hook, payload.caption, hashtagText]
    .filter(Boolean)
    .join('\n\n')
    .trim();
}

function mapMetaPublishError(
  error:
    | { message?: string; code?: number; error_subcode?: number }
    | undefined,
  fallback: string,
): Error {
  const providerMessage = error?.message ?? fallback;
  const code = error?.code;
  const lower = providerMessage.toLowerCase();

  if (code === 190) {
    return new Error(
      'Connection expired. Reconnect this account in Social Accounts.',
    );
  }

  if (
    code === 200 ||
    code === 10 ||
    lower.includes('does not have permission') ||
    lower.includes('permission') ||
    lower.includes('(#200)')
  ) {
    return new Error(
      'Publishing permission is missing. Reconnect this account and grant posting access. If the app is in Development mode, add testers or complete App Review.',
    );
  }

  if (
    code === 368 ||
    code === 506 ||
    code === 341 ||
    lower.includes('community standard') ||
    lower.includes('spam') ||
    lower.includes('restricted') ||
    lower.includes('temporarily blocked')
  ) {
    return new Error(
      'This post was blocked by the social platform’s policies. Publishing for this account is paused until the restriction is resolved and the account is reconnected.',
    );
  }

  return new Error(providerMessage);
}

function toLinkedInPersonUrn(externalAccountId: string): string {
  if (externalAccountId.startsWith('urn:li:person:')) {
    return externalAccountId;
  }
  return `urn:li:person:${externalAccountId}`;
}

const LINKEDIN_DUPLICATE_POST_REGEX =
  /duplicate of (urn:li:(?:share|ugcPost):[\w-]+)/i;

function parseLinkedInDuplicatePostId(message: string): string | undefined {
  return message.match(LINKEDIN_DUPLICATE_POST_REGEX)?.[1];
}

function linkedInPostPublishedUrl(postId: string): string {
  return `https://www.linkedin.com/feed/update/${encodeURIComponent(postId)}/`;
}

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

  protected getEnv(key: string): string | undefined {
    return readEnv(this.config, key);
  }

  getConfigStatus(): SocialProviderConfigStatus {
    const missingEnvVars = this.envKeys.filter((key) => !this.getEnv(key));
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

  constructor(config: ConfigService) {
    super(config);
  }

  getAuthorizationUrl(state: string, redirectUri: string): string {
    this.requireConfigured();
    const clientId = this.getEnv('CREATOR_FACEBOOK_APP_ID')!;
    // Minimal scope lets developers connect before Meta App Review approves
    // publishing permissions. For comment sync add pages_read_user_content
    // (and pages_read_engagement, pages_manage_engagement) after Meta App Review.
    // Publishing photo/feed posts requires pages_manage_posts. Keep
    // pages_show_list so we can resolve Page IDs + page access tokens.
    const scopes = parseOAuthScopes(
      this.config,
      'CREATOR_FACEBOOK_OAUTH_SCOPES',
      ['pages_show_list', 'pages_manage_posts', 'pages_read_engagement'],
    );
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      state,
      scope: scopes.join(','),
      response_type: 'code',
      // Force Meta to re-prompt Pages + permissions after disconnect/reconnect.
      auth_type: 'rerequest',
    });
    return `https://www.facebook.com/v21.0/dialog/oauth?${params.toString()}`;
  }

  async exchangeCode(
    code: string,
    redirectUri: string,
  ): Promise<SocialOAuthTokenResult> {
    this.requireConfigured();
    const clientId = this.getEnv('CREATOR_FACEBOOK_APP_ID')!;
    const clientSecret = this.getEnv('CREATOR_FACEBOOK_APP_SECRET')!;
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

    const longLived = await this.exchangeLongLivedToken(data.access_token);
    const accessToken = longLived.accessToken;
    const accounts = await this.listPages(accessToken);
    const account = accounts[0];
    if (!account) {
      throw new Error(
        'No Facebook Pages were returned. In the Facebook dialog, click Edit settings and select every Page you want to connect.',
      );
    }
    const scopes = parseOAuthScopes(
      this.config,
      'CREATOR_FACEBOOK_OAUTH_SCOPES',
      ['pages_show_list', 'pages_manage_posts', 'pages_read_engagement'],
    );
    return {
      accessToken,
      expiresAt:
        longLived.expiresAt ??
        (data.expires_in
          ? new Date(Date.now() + data.expires_in * 1000)
          : undefined),
      scopes,
      account,
      accounts,
    };
  }

  async refreshAccessToken(): Promise<SocialOAuthTokenResult> {
    throw new Error('Facebook long-lived token refresh is handled separately.');
  }

  async listAccountsFromToken(
    accessToken: string,
  ): Promise<SocialProviderAccount[]> {
    this.requireConfigured();
    return this.listPages(accessToken);
  }

  private async exchangeLongLivedToken(shortLivedToken: string): Promise<{
    accessToken: string;
    expiresAt?: Date;
  }> {
    const clientId = this.getEnv('CREATOR_FACEBOOK_APP_ID')!;
    const clientSecret = this.getEnv('CREATOR_FACEBOOK_APP_SECRET')!;
    const url = new URL('https://graph.facebook.com/v21.0/oauth/access_token');
    url.searchParams.set('grant_type', 'fb_exchange_token');
    url.searchParams.set('client_id', clientId);
    url.searchParams.set('client_secret', clientSecret);
    url.searchParams.set('fb_exchange_token', shortLivedToken);

    const response = await fetch(url);
    if (!response.ok) {
      // Fall back to the short-lived token rather than failing the whole connect.
      return { accessToken: shortLivedToken };
    }
    const data = (await response.json()) as {
      access_token?: string;
      expires_in?: number;
      error?: { message?: string };
    };
    if (!data.access_token) {
      return { accessToken: shortLivedToken };
    }
    return {
      accessToken: data.access_token,
      expiresAt: data.expires_in
        ? new Date(Date.now() + data.expires_in * 1000)
        : undefined,
    };
  }

  private async listPages(
    accessToken: string,
  ): Promise<SocialProviderAccount[]> {
    const pages: SocialProviderAccount[] = [];
    let nextUrl: string | null =
      `https://graph.facebook.com/v21.0/me/accounts?fields=id,name,access_token&limit=100&access_token=${encodeURIComponent(accessToken)}`;

    while (nextUrl) {
      const response = await fetch(nextUrl);
      const data = (await response.json()) as {
        data?: Array<{
          id: string;
          name: string;
          access_token?: string;
        }>;
        paging?: { next?: string };
        error?: { message?: string };
      };

      if (!response.ok || data.error) {
        throw new Error(
          data.error?.message ?? 'Unable to verify Facebook connection.',
        );
      }

      for (const page of data.data ?? []) {
        pages.push({
          externalAccountId: page.id,
          displayName: page.name,
          metadata: {
            pageAccessToken: page.access_token,
            pageName: page.name,
          },
        });
      }

      nextUrl = data.paging?.next ?? null;
    }

    return pages;
  }

  async verifyConnection(accessToken: string): Promise<SocialProviderAccount> {
    const pages = await this.listPages(accessToken);
    const page = pages[0];
    if (!page) {
      throw new Error('No Facebook Pages found for this account.');
    }
    return page;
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
    const message = buildSocialPostMessage(payload);

    const imageUrl = payload.mediaUrls?.[0];
    const imageFile = payload.mediaFiles?.[0];

    if (imageUrl || imageFile) {
      if (!message.trim() && !imageUrl && !imageFile) {
        throw new Error('Post caption is empty.');
      }

      if (imageFile) {
        const form = new FormData();
        form.append('access_token', pageToken);
        form.append('published', 'true');
        if (message.trim()) {
          form.append('caption', message);
        }
        form.append(
          'source',
          new Blob([new Uint8Array(imageFile.buffer)], {
            type: imageFile.contentType,
          }),
          imageFile.fileName ?? 'image.jpg',
        );

        const response = await fetch(
          `https://graph.facebook.com/v21.0/${externalAccountId}/photos`,
          {
            method: 'POST',
            body: form,
          },
        );

        const data = (await response.json()) as {
          id?: string;
          post_id?: string;
          error?: { message?: string; code?: number };
        };

        if (!response.ok || !data.id) {
          throw mapMetaPublishError(
            data.error,
            'Facebook photo publishing failed.',
          );
        }

        const externalPostId = data.post_id ?? data.id;
        return {
          externalPostId,
          publishedUrl: `https://facebook.com/${externalPostId}`,
        };
      }

      const response = await fetch(
        `https://graph.facebook.com/v21.0/${externalAccountId}/photos`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            url: imageUrl,
            published: true,
            ...(message.trim() ? { caption: message } : {}),
            access_token: pageToken,
          }),
        },
      );

      const data = (await response.json()) as {
        id?: string;
        post_id?: string;
        error?: { message?: string; code?: number };
      };

      if (!response.ok || !data.id) {
        throw mapMetaPublishError(
          data.error,
          'Facebook photo publishing failed.',
        );
      }

      const externalPostId = data.post_id ?? data.id;
      return {
        externalPostId,
        publishedUrl: `https://facebook.com/${externalPostId}`,
      };
    }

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
      throw mapMetaPublishError(data.error, 'Facebook publishing failed.');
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
      const data = (await response.json()) as {
        data?: Array<FacebookCommentNode>;
        error?: { message?: string; code?: number; type?: string };
      };

      if (!response.ok || data.error) {
        const detail =
          data.error?.message ??
          `Facebook comments request failed (HTTP ${response.status}).`;
        const permissionDenied =
          data.error?.code === 10 ||
          data.error?.code === 200 ||
          /permission/i.test(detail) ||
          /pages_read_engagement/i.test(detail) ||
          /pages_read_user_content/i.test(detail);

        if (permissionDenied) {
          throw new Error(
            `Facebook permission denied while reading comments: ${detail}`,
          );
        }

        throw new Error(detail);
      }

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

  async refreshPageCredentials(
    accessToken: string,
    externalAccountId: string,
    accountMetadata?: Record<string, unknown>,
  ): Promise<{ pageAccessToken: string; metadata?: Record<string, unknown> }> {
    this.requireConfigured();
    const pages = await this.listPages(accessToken);
    const page =
      pages.find((item) => item.externalAccountId === externalAccountId) ??
      pages[0];
    const pageAccessToken = page?.metadata?.['pageAccessToken'];
    if (typeof pageAccessToken !== 'string' || !pageAccessToken) {
      throw new Error(
        'No Facebook Page access token available. Reconnect Facebook.',
      );
    }

    return {
      pageAccessToken,
      metadata: {
        ...(accountMetadata ?? {}),
        pageAccessToken,
        pageName: page.displayName,
      },
    };
  }

  async fetchPageMetrics(
    accessToken: string,
    externalAccountId: string,
    accountMetadata?: Record<string, unknown>,
  ): Promise<{ followers: number; fanCount?: number }> {
    this.requireConfigured();
    const pageToken =
      (accountMetadata?.['pageAccessToken'] as string | undefined) ??
      accessToken;
    const response = await fetch(
      `https://graph.facebook.com/v21.0/${externalAccountId}?fields=followers_count,fan_count&access_token=${encodeURIComponent(pageToken)}`,
    );
    const data = (await response.json()) as {
      followers_count?: number;
      fan_count?: number;
      error?: { message?: string };
    };

    if (!response.ok || data.error) {
      throw new Error(
        data.error?.message ?? 'Unable to fetch Facebook page metrics.',
      );
    }

    return {
      followers: data.followers_count ?? data.fan_count ?? 0,
      fanCount: data.fan_count,
    };
  }

  async fetchPostInsights(
    accessToken: string,
    _externalAccountId: string,
    externalPostId: string,
    accountMetadata?: Record<string, unknown>,
  ): Promise<SocialPostInsights> {
    this.requireConfigured();
    const pageToken =
      (accountMetadata?.['pageAccessToken'] as string | undefined) ??
      accessToken;
    const url = new URL(
      `https://graph.facebook.com/v21.0/${externalPostId}/insights`,
    );
    url.searchParams.set(
      'metric',
      'post_impressions,post_impressions_unique,post_engaged_users',
    );
    url.searchParams.set('access_token', pageToken);

    const response = await fetch(url);
    const data = (await response.json()) as {
      data?: Array<{ name: string; values?: Array<{ value: number }> }>;
      error?: { message?: string };
    };

    if (!response.ok || data.error) {
      throw new Error(
        data.error?.message ?? 'Unable to fetch Facebook post insights.',
      );
    }

    const metricValue = (name: string) =>
      data.data?.find((row) => row.name === name)?.values?.[0]?.value ?? 0;

    return {
      impressions: metricValue('post_impressions'),
      reach: metricValue('post_impressions_unique'),
      engagements: metricValue('post_engaged_users'),
    };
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

@Injectable()
export class LinkedInSocialProvider extends BaseSocialProvider {
  readonly platform = 'linkedin' as const;
  readonly envKeys = [
    'CREATOR_LINKEDIN_CLIENT_ID',
    'CREATOR_LINKEDIN_CLIENT_SECRET',
  ];

  constructor(config: ConfigService) {
    super(config);
  }

  getAuthorizationUrl(state: string, redirectUri: string): string {
    this.requireConfigured();
    const clientId = this.getEnv('CREATOR_LINKEDIN_CLIENT_ID')!;
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: clientId,
      redirect_uri: redirectUri,
      state,
      scope: 'openid profile email w_member_social',
    });
    return `https://www.linkedin.com/oauth/v2/authorization?${params.toString()}`;
  }

  async exchangeCode(
    code: string,
    redirectUri: string,
  ): Promise<SocialOAuthTokenResult> {
    this.requireConfigured();
    const clientId = this.getEnv('CREATOR_LINKEDIN_CLIENT_ID')!;
    const clientSecret = this.getEnv('CREATOR_LINKEDIN_CLIENT_SECRET')!;

    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri,
      client_id: clientId,
      client_secret: clientSecret,
    });

    const tokenResponse = await fetch(
      'https://www.linkedin.com/oauth/v2/accessToken',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
      },
    );

    const tokenPayload = (await tokenResponse.json().catch(() => null)) as {
      access_token?: string;
      expires_in?: number;
      refresh_token?: string;
      error?: string;
      error_description?: string;
    } | null;

    const accessToken = tokenPayload?.access_token;
    if (!tokenResponse.ok || !accessToken) {
      const detail =
        tokenPayload?.error_description ??
        tokenPayload?.error ??
        `HTTP ${tokenResponse.status}`;
      throw new Error(`LinkedIn token exchange failed: ${detail}`);
    }

    const account = await this.verifyConnection(accessToken);
    return {
      accessToken,
      refreshToken: tokenPayload?.refresh_token,
      expiresAt: tokenPayload?.expires_in
        ? new Date(Date.now() + tokenPayload.expires_in * 1000)
        : undefined,
      scopes: ['openid', 'profile', 'email', 'w_member_social'],
      account,
    };
  }

  async refreshAccessToken(): Promise<SocialOAuthTokenResult> {
    throw new Error('LinkedIn token refresh is not supported in this flow.');
  }

  async verifyConnection(accessToken: string): Promise<SocialProviderAccount> {
    const response = await fetch('https://api.linkedin.com/v2/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!response.ok) {
      throw new Error('Unable to verify LinkedIn connection.');
    }

    const profile = (await response.json()) as {
      sub: string;
      name?: string;
      given_name?: string;
      family_name?: string;
      picture?: string;
      email?: string;
    };

    const displayName =
      profile.name ??
      [profile.given_name, profile.family_name]
        .filter(Boolean)
        .join(' ')
        .trim();

    return {
      externalAccountId: profile.sub,
      displayName: displayName || profile.email || 'LinkedIn account',
      profileImageUrl: profile.picture,
      metadata: { email: profile.email },
    };
  }

  async publishPost(
    accessToken: string,
    externalAccountId: string,
    payload: SocialPublishPayload,
  ): Promise<SocialPublishResult> {
    this.requireConfigured();

    const commentary = buildSocialPostMessage(payload);
    const hasMedia = Boolean(
      payload.mediaUrls?.length || payload.mediaFiles?.length,
    );

    if (!commentary && !hasMedia) {
      throw new Error('Post caption is empty.');
    }

    const author = toLinkedInPersonUrn(externalAccountId);
    const postBody: Record<string, unknown> = {
      author,
      commentary: commentary || ' ',
      visibility: 'PUBLIC',
      distribution: {
        feedDistribution: 'MAIN_FEED',
        targetEntities: [],
        thirdPartyDistributionChannels: [],
      },
      lifecycleState: 'PUBLISHED',
      isReshareDisabledByAuthor: false,
    };

    if (hasMedia && (payload.mediaUrls?.[0] || payload.mediaFiles?.[0])) {
      const imageUrn = await this.uploadLinkedInImage(
        accessToken,
        author,
        payload.mediaUrls?.[0],
        payload.mediaFiles?.[0],
      );
      postBody.content = {
        media: {
          id: imageUrn,
        },
      };
    }

    const response = await fetch('https://api.linkedin.com/rest/posts', {
      method: 'POST',
      headers: linkedInRestHeaders(accessToken, this.config),
      body: JSON.stringify(postBody),
    });

    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as {
        message?: string;
        errorDetailType?: string;
        status?: number;
      } | null;
      const detail =
        errorPayload?.message ??
        errorPayload?.errorDetailType ??
        `HTTP ${response.status}`;

      // A prior retry may have published successfully; LinkedIn rejects exact duplicates.
      const duplicatePostId = parseLinkedInDuplicatePostId(detail);
      if (duplicatePostId) {
        return {
          externalPostId: duplicatePostId,
          publishedUrl: linkedInPostPublishedUrl(duplicatePostId),
          metadata: { author, duplicateDetected: true },
        };
      }

      if (response.status === 401 || response.status === 403) {
        throw new Error(
          response.status === 401
            ? 'Connection expired. Reconnect this account in Social Accounts.'
            : 'Publishing permission is missing. Reconnect this account and grant posting access (including Share on LinkedIn / w_member_social).',
        );
      }

      throw new Error(`LinkedIn publishing failed: ${detail}`);
    }

    const postId =
      response.headers.get('x-restli-id') ??
      response.headers.get('x-linkedin-id') ??
      undefined;

    return {
      externalPostId: postId ?? `linkedin-${Date.now()}`,
      publishedUrl: postId ? linkedInPostPublishedUrl(postId) : undefined,
      metadata: { author },
    };
  }

  private async uploadLinkedInImage(
    accessToken: string,
    ownerUrn: string,
    mediaUrl?: string,
    mediaFile?: { buffer: Buffer; contentType: string },
  ): Promise<string> {
    const initResponse = await fetch(
      'https://api.linkedin.com/rest/images?action=initializeUpload',
      {
        method: 'POST',
        headers: linkedInRestHeaders(accessToken, this.config),
        body: JSON.stringify({
          initializeUploadRequest: {
            owner: ownerUrn,
          },
        }),
      },
    );

    const initPayload = (await initResponse.json().catch(() => null)) as {
      value?: {
        uploadUrl?: string;
        image?: string;
      };
      message?: string;
    } | null;

    if (
      !initResponse.ok ||
      !initPayload?.value?.uploadUrl ||
      !initPayload?.value?.image
    ) {
      throw new Error(
        initPayload?.message ?? 'LinkedIn image upload initialization failed.',
      );
    }

    let mediaBuffer: ArrayBuffer;
    let contentType: string;

    if (mediaFile) {
      mediaBuffer = mediaFile.buffer.buffer.slice(
        mediaFile.buffer.byteOffset,
        mediaFile.buffer.byteOffset + mediaFile.buffer.byteLength,
      ) as ArrayBuffer;
      contentType = mediaFile.contentType;
    } else if (mediaUrl) {
      const mediaResponse = await fetch(mediaUrl);
      if (!mediaResponse.ok) {
        throw new Error('Unable to fetch media for LinkedIn upload.');
      }
      mediaBuffer = await mediaResponse.arrayBuffer();
      contentType =
        mediaResponse.headers.get('content-type') ?? 'application/octet-stream';
    } else {
      throw new Error('No media available for LinkedIn upload.');
    }

    const uploadResponse = await fetch(initPayload.value.uploadUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': contentType,
      },
      body: mediaBuffer,
    });

    if (!uploadResponse.ok) {
      throw new Error('LinkedIn image upload failed.');
    }

    return initPayload.value.image;
  }
}

@Injectable()
export class InstagramSocialProvider extends BaseSocialProvider {
  readonly platform = 'instagram' as const;
  readonly envKeys = [
    'CREATOR_INSTAGRAM_APP_ID',
    'CREATOR_INSTAGRAM_APP_SECRET',
  ];

  constructor(config: ConfigService) {
    super(config);
  }

  private resolveAppCredentials() {
    const instagramAppId = this.getEnv('CREATOR_INSTAGRAM_APP_ID');
    const instagramAppSecret = this.getEnv('CREATOR_INSTAGRAM_APP_SECRET');
    if (instagramAppId?.trim() && instagramAppSecret?.trim()) {
      return {
        appId: instagramAppId.trim(),
        appSecret: instagramAppSecret.trim(),
      };
    }

    const facebookAppId = this.getEnv('CREATOR_FACEBOOK_APP_ID');
    const facebookAppSecret = this.getEnv('CREATOR_FACEBOOK_APP_SECRET');
    return {
      appId: facebookAppId?.trim() ?? '',
      appSecret: facebookAppSecret?.trim() ?? '',
    };
  }

  override getConfigStatus(): SocialProviderConfigStatus {
    const { appId, appSecret } = this.resolveAppCredentials();
    if (appId && appSecret) {
      return { configured: true, missingEnvVars: [] };
    }
    return {
      configured: false,
      missingEnvVars: this.envKeys,
    };
  }

  protected override requireConfigured(): void {
    const { appId, appSecret } = this.resolveAppCredentials();
    if (!appId || !appSecret) {
      throw new Error(
        `${this.label} is not configured. Set Instagram or Facebook app credentials.`,
      );
    }
  }

  getAuthorizationUrl(state: string, redirectUri: string): string {
    this.requireConfigured();
    const { appId } = this.resolveAppCredentials();
    const scopes = parseOAuthScopes(
      this.config,
      'CREATOR_INSTAGRAM_OAUTH_SCOPES',
      [...DEFAULT_CREATOR_INSTAGRAM_OAUTH_SCOPES],
    );
    const params = new URLSearchParams({
      client_id: appId,
      redirect_uri: redirectUri,
      state,
      scope: scopes.join(','),
      response_type: 'code',
      display: 'page',
      extras: JSON.stringify({
        setup: { channel: 'IG_API_ONBOARDING' },
      }),
    });
    return `https://www.facebook.com/v21.0/dialog/oauth?${params.toString()}`;
  }

  async exchangeCode(
    code: string,
    redirectUri: string,
  ): Promise<SocialOAuthTokenResult> {
    this.requireConfigured();
    const { appId, appSecret } = this.resolveAppCredentials();
    const tokenUrl = new URL(
      'https://graph.facebook.com/v21.0/oauth/access_token',
    );
    tokenUrl.searchParams.set('client_id', appId);
    tokenUrl.searchParams.set('client_secret', appSecret);
    tokenUrl.searchParams.set('redirect_uri', redirectUri);
    tokenUrl.searchParams.set('code', code);

    const response = await fetch(tokenUrl);
    if (!response.ok) {
      throw new Error('Instagram token exchange failed.');
    }

    const data = (await response.json()) as {
      access_token: string;
      expires_in?: number;
    };

    const account = await this.verifyConnection(data.access_token);
    const scopes = parseOAuthScopes(
      this.config,
      'CREATOR_INSTAGRAM_OAUTH_SCOPES',
      [...DEFAULT_CREATOR_INSTAGRAM_OAUTH_SCOPES],
    );
    return {
      accessToken: data.access_token,
      expiresAt: data.expires_in
        ? new Date(Date.now() + data.expires_in * 1000)
        : undefined,
      scopes,
      account,
    };
  }

  async refreshAccessToken(): Promise<SocialOAuthTokenResult> {
    throw new Error(
      'Instagram token refresh is handled via Meta long-lived tokens.',
    );
  }

  async verifyConnection(accessToken: string): Promise<SocialProviderAccount> {
    const pagesResponse = await fetch(
      `https://graph.facebook.com/v21.0/me/accounts?access_token=${encodeURIComponent(accessToken)}`,
    );
    if (!pagesResponse.ok) {
      throw new Error('Unable to load Facebook Pages for Instagram.');
    }

    const pagesData = (await pagesResponse.json()) as {
      data?: Array<{ id: string; name: string; access_token?: string }>;
    };
    const page = pagesData.data?.[0];
    if (!page?.access_token) {
      throw new Error(
        'No Facebook Page found. Connect a Page linked to your Instagram Business account.',
      );
    }

    const igResponse = await fetch(
      `https://graph.facebook.com/v21.0/${page.id}?fields=instagram_business_account{id,username,name,profile_picture_url}&access_token=${encodeURIComponent(page.access_token)}`,
    );
    if (!igResponse.ok) {
      throw new Error(
        'Unable to find an Instagram Business account for this Page.',
      );
    }

    const igData = (await igResponse.json()) as {
      instagram_business_account?: {
        id: string;
        username?: string;
        name?: string;
        profile_picture_url?: string;
      };
    };

    const igAccount = igData.instagram_business_account;
    if (!igAccount?.id) {
      throw new Error(
        'This Facebook Page is not linked to an Instagram Business account.',
      );
    }

    return {
      externalAccountId: igAccount.id,
      username: igAccount.username,
      displayName: igAccount.name ?? igAccount.username ?? 'Instagram account',
      profileImageUrl: igAccount.profile_picture_url,
      metadata: {
        pageId: page.id,
        pageAccessToken: page.access_token,
      },
    };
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
      const missingEnvVars = envKeys.filter((key) => !readEnv(config, key));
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

  constructor(
    config: ConfigService,
    @Inject(FacebookSocialProvider)
    facebook: FacebookSocialProvider,
    @Inject(InstagramSocialProvider)
    instagram: InstagramSocialProvider,
    @Inject(LinkedInSocialProvider)
    linkedin: LinkedInSocialProvider,
  ) {
    this.providers = new Map<CreatorSocialPlatform, ISocialProvider>([
      ['facebook', facebook],
      ['instagram', instagram],
      ['linkedin', linkedin],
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
      readEnv(this.config, 'CREATOR_TOKEN_ENCRYPTION_KEY') ??
      readEnv(this.config, 'JWT_ACCESS_SECRET') ??
      'development-only-secret-key-32chars!!';
    return createHash('sha256').update(secret).digest();
  }
}

export type { SocialOAuthStartResult };
