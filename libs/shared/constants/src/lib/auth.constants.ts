/** Wall-clock session lifetime (refresh token / cookie), aligned with JWT_REFRESH_EXPIRES_IN. */
export const SESSION_TTL_MS = 14 * 24 * 60 * 60 * 1000;

/** Refresh access token this many ms before JWT access expiry. */
export const ACCESS_TOKEN_REFRESH_LEAD_MS = 60_000;
