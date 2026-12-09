import { BadGatewayException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const DEV_TURNSTILE_SITE_KEY = '1x00000000000000000000AA';
const DEV_TURNSTILE_SECRET_KEY = '1x0000000000000000000000000000000AA';

export function resolveTurnstileSiteKey(config: ConfigService): string | null {
  const configured = config.get<string>('TURNSTILE_SITE_KEY')?.trim();
  if (configured) return configured;
  if (config.get<string>('NODE_ENV') !== 'production') {
    return DEV_TURNSTILE_SITE_KEY;
  }
  return null;
}

export function resolveTurnstileSecretKey(
  config: ConfigService,
): string | null {
  const configured = config.get<string>('TURNSTILE_SECRET_KEY')?.trim();
  if (configured) return configured;
  if (config.get<string>('NODE_ENV') !== 'production') {
    return DEV_TURNSTILE_SECRET_KEY;
  }
  return null;
}

export function turnstilePublicConfig(config: ConfigService) {
  const siteKey = resolveTurnstileSiteKey(config);
  const secret = resolveTurnstileSecretKey(config);
  return {
    turnstileSiteKey: siteKey,
    captchaRequired: Boolean(secret),
  };
}

export async function verifyTurnstileToken(
  token: string | undefined,
  config: ConfigService,
): Promise<void> {
  const secret = resolveTurnstileSecretKey(config);
  if (!secret) {
    return;
  }

  if (!token?.trim()) {
    throw new BadRequestException(
      'Complete the security check before sending your message.',
    );
  }

  const body = new URLSearchParams({
    secret,
    response: token,
  });

  let payload: { success?: boolean; 'error-codes'?: string[] };
  try {
    const response = await fetch(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
      },
    );
    payload = (await response.json()) as typeof payload;
  } catch {
    throw new BadGatewayException(
      'Unable to verify the security check. Please try again.',
    );
  }

  if (!payload.success) {
    throw new BadRequestException(
      'Security check failed. Please complete the captcha and try again.',
    );
  }
}
