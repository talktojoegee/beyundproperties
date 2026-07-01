import { SESSION_TTL_MS } from '@saas/constants';

export const REFRESH_TOKEN_COOKIE = 'refresh_token';

export function getRefreshTokenCookieOptions(_rememberMe = false) {
  return {
    httpOnly: true,
    secure: process.env['NODE_ENV'] === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: SESSION_TTL_MS,
  };
}
