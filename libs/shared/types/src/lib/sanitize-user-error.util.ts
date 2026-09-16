export interface SanitizeUserErrorOptions {
  fallback?: string;
  httpStatus?: number;
}

const DEFAULT_FALLBACK = 'Something went wrong. Please try again.';

const VENDOR_PATTERN =
  /\b(openai|poyo|suno|wavespeed|fal\.ai|fal ai|replicate|elevenlabs|runway|anthropic|claude|gemini|chatgpt|gpt-\d|paystack|stripe|facebook|instagram|linkedin|whatsapp|tiktok|youtube|threads|pinterest|bluesky|meta graph|graph api|aws s3|amazon s3|arn:aws|doculator|mailtrap|kudisms)\b/i;

const RAW_API_PATTERN =
  /(\{\s*"error"|\(\d{3}\):|insufficient_quota|credit_balance_exhausted|rate limit exceeded|api error|failed \(\d{3}\)|bearer token|api_key|not authenticated|token exchange failed)/i;

export function isUnsafeUserErrorMessage(message: string): boolean {
  const trimmed = message.trim();
  if (!trimmed) {
    return true;
  }
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    return true;
  }
  if (VENDOR_PATTERN.test(trimmed)) {
    return true;
  }
  if (RAW_API_PATTERN.test(trimmed)) {
    return true;
  }
  if (trimmed.length > 320 && /https?:\/\//i.test(trimmed)) {
    return true;
  }
  return false;
}

function mapUnsafeMessage(raw: string, fallback: string): string {
  const lower = raw.toLowerCase();

  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Too many requests. Please wait a moment and try again.';
  }

  if (
    lower.includes('quota') ||
    lower.includes('credit_balance') ||
    lower.includes('no credits remaining')
  ) {
    return 'Service credits are temporarily unavailable. Please try again later.';
  }

  if (
    lower.includes('permission denied') ||
    lower.includes('does not have permission') ||
    lower.includes('pages_manage_posts') ||
    lower.includes('app review') ||
    lower.includes('development mode')
  ) {
    return 'Publishing permission is missing. Reconnect this account, grant posting access, and ensure your app can publish (Development testers or App Review).';
  }

  if (
    lower.includes('community standard') ||
    lower.includes('policy') ||
    lower.includes('restricted') ||
    lower.includes('violat') ||
    lower.includes('blocked by the social platform') ||
    lower.includes('publishing for this account is paused')
  ) {
    return 'This post was blocked by the social platform’s policies. Publishing for this account is paused until the restriction is resolved and the account is reconnected.';
  }

  if (
    lower.includes('oauth') ||
    lower.includes('token exchange') ||
    lower.includes('connection expired') ||
    lower.includes('reconnect')
  ) {
    return 'Connection expired or incomplete. Reconnect this account in Social Accounts and grant posting permission.';
  }

  if (
    lower.includes('could not prepare the image') ||
    lower.includes('prepare media')
  ) {
    return 'The image could not be prepared for publishing. Check storage permissions and try again.';
  }

  if (lower.includes('invalid image') || lower.includes('image_urls')) {
    return 'The source image could not be used. Try another image or upload a different file.';
  }

  if (lower.includes('not configured')) {
    return 'This feature is temporarily unavailable. Please contact support.';
  }

  if (lower.includes('publish') || lower.includes('posting')) {
    return 'Publishing failed. Please try again.';
  }

  if (lower.includes('generation')) {
    return 'Generation failed. Please try again.';
  }

  return fallback;
}

export function sanitizeUserErrorMessage(
  message: string | undefined | null,
  options: SanitizeUserErrorOptions = {},
): string {
  const fallback = options.fallback ?? DEFAULT_FALLBACK;
  const trimmed = message?.trim();

  if (!trimmed) {
    return fallback;
  }

  if (options.httpStatus !== undefined && options.httpStatus >= 500) {
    if (isUnsafeUserErrorMessage(trimmed)) {
      return mapUnsafeMessage(trimmed, fallback);
    }
  }

  if (isUnsafeUserErrorMessage(trimmed)) {
    return mapUnsafeMessage(trimmed, fallback);
  }

  return trimmed;
}

export function sanitizeUserErrorDetails(
  details: Array<{ field?: string; message: string }>,
  fallback = DEFAULT_FALLBACK,
): Array<{ field?: string; message: string }> {
  return details.map((detail) => ({
    ...detail,
    message: sanitizeUserErrorMessage(detail.message, { fallback }),
  }));
}
