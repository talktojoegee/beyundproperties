import {
  CreatorPlatformCapabilities,
  CreatorSocialPlatform,
  CREATOR_PLATFORM_CAPABILITIES,
  CREATOR_PLATFORM_LABELS,
  CREATOR_SOCIAL_PLATFORMS,
} from '@saas/constants';

export interface SocialProviderAccount {
  externalAccountId: string;
  username?: string;
  displayName?: string;
  profileImageUrl?: string;
  metadata?: Record<string, unknown>;
}

export interface SocialOAuthStartResult {
  authorizationUrl: string;
  state: string;
}

export interface SocialOAuthTokenResult {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: Date;
  scopes: string[];
  account: SocialProviderAccount;
  /** When a provider can return multiple publishable accounts (e.g. Facebook Pages). */
  accounts?: SocialProviderAccount[];
}

export interface SocialProviderConfigStatus {
  configured: boolean;
  missingEnvVars: string[];
}

export interface SocialPublishMediaFile {
  buffer: Buffer;
  contentType: string;
  fileName?: string;
}

export interface SocialPublishPayload {
  caption: string;
  hook?: string;
  hashtags?: string[];
  mediaUrls?: string[];
  mediaFiles?: SocialPublishMediaFile[];
  platformSettings?: Record<string, unknown>;
}

export interface SocialPublishResult {
  externalPostId: string;
  publishedUrl?: string;
  metadata?: Record<string, unknown>;
}

export interface SocialEngagementItem {
  externalId: string;
  type: 'comment' | 'mention' | 'dm' | 'reply';
  message: string;
  authorName?: string;
  authorUsername?: string;
  authorExternalId?: string;
  authorAvatarUrl?: string;
  externalPostId?: string;
  parentExternalId?: string;
  externalCreatedAt: Date;
  metadata?: Record<string, unknown>;
}

export interface SocialEngagementReplyResult {
  externalReplyId: string;
  metadata?: Record<string, unknown>;
}

export interface SocialPostInsights {
  impressions: number;
  reach: number;
  engagements: number;
  clicks?: number;
}

export interface ISocialProvider {
  readonly platform: CreatorSocialPlatform;
  readonly label: string;
  readonly capabilities: CreatorPlatformCapabilities;
  getConfigStatus(): SocialProviderConfigStatus;
  getAuthorizationUrl(state: string, redirectUri: string): string;
  exchangeCode(
    code: string,
    redirectUri: string,
  ): Promise<SocialOAuthTokenResult>;
  refreshAccessToken(refreshToken: string): Promise<SocialOAuthTokenResult>;
  verifyConnection(accessToken: string): Promise<SocialProviderAccount>;
  publishPost?(
    accessToken: string,
    externalAccountId: string,
    payload: SocialPublishPayload,
    accountMetadata?: Record<string, unknown>,
  ): Promise<SocialPublishResult>;
  fetchEngagement?(
    accessToken: string,
    externalAccountId: string,
    options: { externalPostIds: string[]; since?: Date },
    accountMetadata?: Record<string, unknown>,
  ): Promise<SocialEngagementItem[]>;
  replyToEngagement?(
    accessToken: string,
    externalAccountId: string,
    externalEngagementId: string,
    message: string,
    accountMetadata?: Record<string, unknown>,
  ): Promise<SocialEngagementReplyResult>;
  fetchPostInsights?(
    accessToken: string,
    externalAccountId: string,
    externalPostId: string,
    accountMetadata?: Record<string, unknown>,
  ): Promise<SocialPostInsights>;
  fetchPageMetrics?(
    accessToken: string,
    externalAccountId: string,
    accountMetadata?: Record<string, unknown>,
  ): Promise<{ followers: number; fanCount?: number }>;
  refreshPageCredentials?(
    accessToken: string,
    externalAccountId: string,
    accountMetadata?: Record<string, unknown>,
  ): Promise<{ pageAccessToken: string; metadata?: Record<string, unknown> }>;
  /** Re-list publishable accounts (e.g. Facebook Pages) for an existing user token. */
  listAccountsFromToken?(accessToken: string): Promise<SocialProviderAccount[]>;
}

export function isCreatorSocialPlatform(
  value: string,
): value is CreatorSocialPlatform {
  return (CREATOR_SOCIAL_PLATFORMS as readonly string[]).includes(value);
}

export function getPlatformLabel(platform: CreatorSocialPlatform): string {
  return CREATOR_PLATFORM_LABELS[platform];
}

export function getPlatformCapabilities(
  platform: CreatorSocialPlatform,
): CreatorPlatformCapabilities {
  return CREATOR_PLATFORM_CAPABILITIES[platform];
}
