export interface AuthUser {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  emailVerified: boolean;
  uiPreferences?: {
    wallpaper: {
      source: 'none' | 'preset' | 'custom';
      presetId?: string | null;
      customUrl?: string | null;
    };
  };
}

export interface AuthTenant {
  id: string;
  slug: string;
  name: string;
}

export interface AuthSession {
  id: string;
  deviceName: string | null;
  deviceType: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  lastActiveAt: Date;
  createdAt: Date;
  isCurrent: boolean;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface RegisterAccountInput {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  tenantName: string;
  tenantSlug: string;
  industryId: string;
}

export interface LoginInput {
  email: string;
  password: string;
  tenantSlug?: string;
  rememberMe?: boolean;
}

export interface AuthContext {
  ipAddress?: string;
  userAgent?: string;
  deviceName?: string;
  deviceType?: string;
}

export interface AuthenticatedUser {
  userId: string;
  email: string;
  sessionId: string;
  tenantId?: string;
  tenantSlug?: string;
  membershipId?: string;
}

export interface IAuthRepository {
  findUserByEmail(email: string): Promise<AuthUser | null>;
  findUserById(id: string): Promise<AuthUser | null>;
  emailExists(email: string): Promise<boolean>;
  tenantSlugExists(slug: string): Promise<boolean>;
  createAccount(input: RegisterAccountInput): Promise<{
    user: AuthUser;
    tenant: AuthTenant;
    membershipId: string;
  }>;
  resolveMembership(
    userId: string,
    tenantSlug?: string,
  ): Promise<{ tenant: AuthTenant; membershipId: string } | null>;
  updateLastLogin(userId: string): Promise<void>;
  setEmailVerified(userId: string): Promise<void>;
  updatePassword(userId: string, passwordHash: string): Promise<void>;
}

export interface ITokenRepository {
  createRefreshToken(input: {
    userId: string;
    tenantId?: string;
    tokenHash: string;
    expiresAt: Date;
    ipAddress?: string;
    deviceInfo?: Record<string, unknown>;
  }): Promise<{ id: string }>;

  createSession(input: {
    userId: string;
    tenantId?: string;
    refreshTokenId: string;
    deviceName?: string;
    deviceType?: string;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<{ id: string }>;

  findRefreshTokenByHash(tokenHash: string): Promise<{
    id: string;
    userId: string;
    tenantId: string | null;
    expiresAt: Date;
    revokedAt: Date | null;
  } | null>;

  revokeRefreshToken(id: string): Promise<void>;
  revokeAllUserTokens(userId: string): Promise<void>;
  touchSession(sessionId: string): Promise<void>;
  listSessions(
    userId: string,
    currentSessionId: string,
  ): Promise<AuthSession[]>;
  revokeSession(sessionId: string, userId: string): Promise<boolean>;

  createPasswordResetToken(input: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void>;

  consumePasswordResetToken(
    tokenHash: string,
  ): Promise<{ userId: string } | null>;

  createEmailVerificationToken(input: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void>;

  consumeEmailVerificationToken(
    tokenHash: string,
  ): Promise<{ userId: string } | null>;
}

export const AUTH_REPOSITORY = Symbol('AUTH_REPOSITORY');
export const TOKEN_REPOSITORY = Symbol('TOKEN_REPOSITORY');
