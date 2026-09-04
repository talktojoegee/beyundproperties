export type SocialPublishErrorKind =
  | 'transient'
  | 'auth'
  | 'permission'
  | 'policy'
  | 'unsupported'
  | 'validation'
  | 'unknown';

export interface ClassifiedSocialPublishError {
  kind: SocialPublishErrorKind;
  /** Safe to retry automatically */
  retryable: boolean;
  /** Quarantine / mark the social account unhealthy (any platform) */
  quarantineAccount: boolean;
  accountStatus: 'error' | 'expired' | null;
  healthScore: number | null;
  healthMessage: string | null;
  userMessage: string;
}

/**
 * Platform-agnostic classification for Facebook, Instagram, LinkedIn, X,
 * TikTok, YouTube, Threads, Pinterest, Bluesky, etc.
 *
 * Policy / auth / permission failures quarantine that tenant social account
 * and stop automatic retries. Unsupported or validation errors do not.
 */
export function classifySocialPublishError(
  error: unknown,
): ClassifiedSocialPublishError {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : 'Publishing failed.';
  const lower = raw.toLowerCase();

  if (
    lower.includes('not configured yet') ||
    lower.includes('does not support publishing') ||
    lower.includes('publishing is not configured') ||
    lower.includes('unsupported platform')
  ) {
    return {
      kind: 'unsupported',
      retryable: false,
      quarantineAccount: false,
      accountStatus: null,
      healthScore: null,
      healthMessage: null,
      userMessage:
        'Publishing is not available for this platform yet. Choose another connected account.',
    };
  }

  if (
    lower.includes('caption is empty') ||
    lower.includes('no content variant') ||
    lower.includes('could not prepare the image') ||
    lower.includes('could not store the image') ||
    lower.includes('source image')
  ) {
    return {
      kind: 'validation',
      retryable: false,
      quarantineAccount: false,
      accountStatus: null,
      healthScore: null,
      healthMessage: null,
      userMessage: sanitizeSoft(raw),
    };
  }

  if (
    lower.includes('rate limit') ||
    lower.includes('too many requests') ||
    lower.includes('429') ||
    lower.includes('try again') ||
    lower.includes('timeout') ||
    lower.includes('temporarily unavailable') ||
    lower.includes('etimedout') ||
    lower.includes('econnreset') ||
    lower.includes('fetch failed') ||
    lower.includes('service unavailable') ||
    lower.includes('503') ||
    lower.includes('502')
  ) {
    return {
      kind: 'transient',
      retryable: true,
      quarantineAccount: false,
      accountStatus: null,
      healthScore: null,
      healthMessage: null,
      userMessage:
        'Publishing was temporarily unavailable. It will be retried automatically.',
    };
  }

  if (
    lower.includes('connection expired') ||
    lower.includes('token expired') ||
    lower.includes('token is invalid') ||
    lower.includes('invalid token') ||
    lower.includes('oauth') ||
    lower.includes('unauthorized') ||
    lower.includes('authentication') ||
    lower.includes('(#190)') ||
    lower.includes('401') ||
    /\b190\b/.test(lower) ||
    lower.includes('reconnect your account') ||
    lower.includes('session has expired') ||
    lower.includes('access token')
  ) {
    return {
      kind: 'auth',
      retryable: false,
      quarantineAccount: true,
      accountStatus: 'expired',
      healthScore: 20,
      healthMessage:
        'Connection expired. Reconnect this account in Social Accounts.',
      userMessage:
        'Connection expired. Reconnect this account in Social Accounts.',
    };
  }

  if (
    lower.includes('permission denied') ||
    lower.includes('does not have permission') ||
    lower.includes('insufficient permission') ||
    lower.includes('missing scope') ||
    lower.includes('required scope') ||
    lower.includes('pages_manage_posts') ||
    lower.includes('w_member_social') ||
    lower.includes('instagram_business_content_publish') ||
    lower.includes('tweet.write') ||
    lower.includes('video.upload') ||
    lower.includes('app review') ||
    lower.includes('(#200)') ||
    lower.includes('(#10)') ||
    lower.includes('403') ||
    lower.includes('forbidden')
  ) {
    return {
      kind: 'permission',
      retryable: false,
      quarantineAccount: true,
      accountStatus: 'error',
      healthScore: 35,
      healthMessage:
        'Publishing permission is missing. Reconnect and grant posting access.',
      userMessage:
        'Publishing permission is missing. Reconnect this account and grant posting access.',
    };
  }

  if (
    // Meta / Facebook / Instagram
    lower.includes('community standard') ||
    lower.includes('community standards') ||
    lower.includes('(#368)') ||
    lower.includes('(#506)') ||
    lower.includes('(#341)') ||
    // LinkedIn
    (lower.includes('duplicate') && lower.includes('share')) ||
    lower.includes('content is not available') ||
    // X / Twitter
    lower.includes('violat') ||
    lower.includes('against twitter rules') ||
    lower.includes('against x rules') ||
    lower.includes('suspended') ||
    lower.includes('account is locked') ||
    lower.includes('user is over daily status update limit') ||
    // TikTok / YouTube / general
    lower.includes('policy') ||
    lower.includes('terms of service') ||
    lower.includes('community guideline') ||
    lower.includes('restricted') ||
    lower.includes('spam') ||
    lower.includes('shadowban') ||
    lower.includes('disabled for posting') ||
    lower.includes('temporarily blocked') ||
    lower.includes('account has been banned') ||
    lower.includes('account is banned') ||
    lower.includes('content was rejected') ||
    lower.includes('content rejected') ||
    lower.includes('moderation') ||
    lower.includes('not allowed to post') ||
    lower.includes('publishing for this account is paused') ||
    (lower.includes('blocked') &&
      (lower.includes('post') ||
        lower.includes('account') ||
        lower.includes('platform') ||
        lower.includes('policy')))
  ) {
    return {
      kind: 'policy',
      retryable: false,
      quarantineAccount: true,
      accountStatus: 'error',
      healthScore: 10,
      healthMessage:
        'This account is restricted by the social platform. Resolve the issue in the platform dashboard, then reconnect.',
      userMessage:
        'This post was blocked by the social platform’s policies. Publishing for this account is paused until the restriction is resolved and the account is reconnected.',
    };
  }

  if (lower.includes('disconnected')) {
    return {
      kind: 'auth',
      retryable: false,
      quarantineAccount: true,
      accountStatus: 'expired',
      healthScore: 15,
      healthMessage: 'Account is disconnected. Reconnect in Social Accounts.',
      userMessage: 'Account is disconnected. Reconnect in Social Accounts.',
    };
  }

  return {
    kind: 'unknown',
    retryable: true,
    quarantineAccount: false,
    accountStatus: null,
    healthScore: null,
    healthMessage: null,
    userMessage: sanitizeSoft(raw),
  };
}

function sanitizeSoft(message: string): string {
  const trimmed = message.trim();
  if (!trimmed) {
    return 'Publishing failed. Please try again.';
  }
  return trimmed.length > 280 ? `${trimmed.slice(0, 277)}...` : trimmed;
}
