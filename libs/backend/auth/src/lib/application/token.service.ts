import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { AuthenticatedUser } from '@saas/domain-identity';
import { parseDurationToMs } from '@saas/utils';

export interface AccessTokenPayload {
  sub: string;
  email: string;
  sessionId: string;
  tenantId?: string;
  tenantSlug?: string;
  membershipId?: string;
}

@Injectable()
export class TokenService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  get accessExpiresIn(): string {
    return this.configService.get<string>('JWT_ACCESS_EXPIRES_IN', '15m');
  }

  get refreshExpiresIn(): string {
    return this.configService.get<string>('JWT_REFRESH_EXPIRES_IN', '14d');
  }

  get rememberMeExpiresIn(): string {
    return this.configService.get<string>('JWT_REMEMBER_ME_EXPIRES_IN', '14d');
  }

  createAccessToken(payload: AccessTokenPayload): string {
    return this.jwtService.sign(payload, {
      secret: this.configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
      expiresIn: this.getAccessExpiresInSeconds(),
    });
  }

  createRefreshToken(payload: AccessTokenPayload): string {
    return this.jwtService.sign(payload, {
      secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
      expiresIn: this.getRefreshExpiresInSeconds(),
    });
  }

  verifyAccessToken(token: string): AccessTokenPayload {
    return this.jwtService.verify<AccessTokenPayload>(token, {
      secret: this.configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
    });
  }

  verifyRefreshToken(token: string): AccessTokenPayload {
    return this.jwtService.verify<AccessTokenPayload>(token, {
      secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
    });
  }

  getRefreshExpiry(rememberMe: boolean): Date {
    const duration = rememberMe
      ? this.rememberMeExpiresIn
      : this.refreshExpiresIn;
    return new Date(Date.now() + parseDurationToMs(duration));
  }

  getAccessExpiresInSeconds(): number {
    return Math.floor(parseDurationToMs(this.accessExpiresIn) / 1000);
  }

  getRefreshExpiresInSeconds(): number {
    return Math.floor(parseDurationToMs(this.refreshExpiresIn) / 1000);
  }

  toAuthenticatedUser(payload: AccessTokenPayload): AuthenticatedUser {
    return {
      userId: payload.sub,
      email: payload.email,
      sessionId: payload.sessionId,
      tenantId: payload.tenantId,
      tenantSlug: payload.tenantSlug,
      membershipId: payload.membershipId,
    };
  }
}
