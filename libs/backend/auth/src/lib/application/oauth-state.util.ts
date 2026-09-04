import { createHmac, randomBytes, timingSafeEqual } from 'crypto';

export type OAuthIntent = 'signin' | 'signup';
export type OAuthProviderName = 'google' | 'facebook';

export function createOAuthNonce(): string {
  return randomBytes(16).toString('hex');
}

export function signOAuthState(
  secret: string,
  payload: { intent: OAuthIntent; nonce: string },
): string {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = createHmac('sha256', secret)
    .update(body)
    .digest('base64url');
  return `${body}.${signature}`;
}

export function verifyOAuthState(
  secret: string,
  state: string,
): { intent: OAuthIntent; nonce: string } | null {
  const dot = state.indexOf('.');
  if (dot <= 0) {
    return null;
  }

  const body = state.slice(0, dot);
  const signature = state.slice(dot + 1);
  const expected = createHmac('sha256', secret)
    .update(body)
    .digest('base64url');

  try {
    const sigBuf = Buffer.from(signature);
    const expectedBuf = Buffer.from(expected);
    if (
      sigBuf.length !== expectedBuf.length ||
      !timingSafeEqual(sigBuf, expectedBuf)
    ) {
      return null;
    }
  } catch {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(body, 'base64url').toString('utf8'),
    ) as { intent?: string; nonce?: string };

    if (parsed.intent !== 'signin' && parsed.intent !== 'signup') {
      return null;
    }
    if (typeof parsed.nonce !== 'string' || !parsed.nonce) {
      return null;
    }

    return { intent: parsed.intent, nonce: parsed.nonce };
  } catch {
    return null;
  }
}

export function parseOAuthProvider(value: string): OAuthProviderName | null {
  if (value === 'google' || value === 'facebook') {
    return value;
  }
  return null;
}
