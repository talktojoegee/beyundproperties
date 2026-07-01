import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Public, ZodBody } from '@saas/backend-core';
import { SkipTenant } from '@saas/tenancy';
import {
  forgotPasswordSchema,
  loginSchema,
  refreshTokenSchema,
  registerSchema,
  resendVerificationSchema,
  resetPasswordSchema,
  changePasswordSchema,
  verifyEmailSchema,
} from '@saas/validation';
import { Request, Response } from 'express';
import { AuthService } from '../application/auth.service';
import {
  CurrentUser,
  RequestContext,
} from '../presentation/decorators/auth.decorators';
import {
  REFRESH_TOKEN_COOKIE,
  getRefreshTokenCookieOptions,
} from '../presentation/cookies/auth.cookies';
import { AuthenticatedUser, AuthContext } from '@saas/domain-identity';

@Controller('auth')
@SkipTenant()
@Throttle({ default: { limit: 20, ttl: 60_000 } })
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  async register(
    @Body(ZodBody(registerSchema))
    body: ReturnType<typeof registerSchema.parse>,
    @RequestContext() context: AuthContext,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.register(body, context);
    this.setRefreshCookie(res, result.tokens.refreshToken, false);
    return this.toAuthResponse(result);
  }

  @Public()
  @Post('login')
  async login(
    @Body(ZodBody(loginSchema)) body: ReturnType<typeof loginSchema.parse>,
    @RequestContext() context: AuthContext,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.login(body, context);
    this.setRefreshCookie(
      res,
      result.tokens.refreshToken,
      body.rememberMe ?? false,
    );
    return this.toAuthResponse(result);
  }

  @Public()
  @Post('refresh')
  async refresh(
    @Body(ZodBody(refreshTokenSchema))
    body: ReturnType<typeof refreshTokenSchema.parse>,
    @Req() req: Request,
    @RequestContext() context: AuthContext,
    @Res({ passthrough: true }) res: Response,
  ) {
    const refreshToken =
      body.refreshToken ?? req.cookies?.[REFRESH_TOKEN_COOKIE];

    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token is required');
    }

    const result = await this.authService.refresh(refreshToken, context);
    this.setRefreshCookie(res, result.tokens.refreshToken, true);
    return this.toAuthResponse(result);
  }

  @Post('logout')
  async logout(
    @CurrentUser() user: AuthenticatedUser,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.authService.logout(user.sessionId, user.userId);
    res.clearCookie(REFRESH_TOKEN_COOKIE, { path: '/' });
    return { message: 'Logged out successfully' };
  }

  @Post('logout-all')
  async logoutAll(
    @CurrentUser() user: AuthenticatedUser,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.authService.logoutAll(user.userId);
    res.clearCookie(REFRESH_TOKEN_COOKIE, { path: '/' });
    return { message: 'All sessions revoked' };
  }

  @Public()
  @Post('forgot-password')
  async forgotPassword(
    @Body(ZodBody(forgotPasswordSchema))
    body: ReturnType<typeof forgotPasswordSchema.parse>,
  ) {
    await this.authService.forgotPassword(body);
    return {
      message:
        'If an account exists for that email, a reset link has been sent.',
    };
  }

  @Public()
  @Post('reset-password')
  async resetPassword(
    @Body(ZodBody(resetPasswordSchema))
    body: ReturnType<typeof resetPasswordSchema.parse>,
  ) {
    await this.authService.resetPassword(body);
    return { message: 'Password reset successfully' };
  }

  @Post('change-password')
  async changePassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(changePasswordSchema))
    body: ReturnType<typeof changePasswordSchema.parse>,
  ) {
    await this.authService.changePassword(user.userId, body);
    return { message: 'Password changed successfully' };
  }

  @Public()
  @Post('verify-email')
  async verifyEmail(
    @Body(ZodBody(verifyEmailSchema))
    body: ReturnType<typeof verifyEmailSchema.parse>,
  ) {
    await this.authService.verifyEmail(body);
    return { message: 'Email verified successfully' };
  }

  @Public()
  @Post('resend-verification')
  async resendVerification(
    @Body(ZodBody(resendVerificationSchema))
    body: ReturnType<typeof resendVerificationSchema.parse>,
  ) {
    await this.authService.resendVerification(body);
    return { message: 'If eligible, a verification email has been sent.' };
  }

  @Get('me')
  async me(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.getMe(user.userId);
  }

  @Get('permissions')
  async permissions(@CurrentUser() user: AuthenticatedUser) {
    if (!user.membershipId) {
      throw new UnauthorizedException(
        'Tenant membership required. Log in with a tenant context.',
      );
    }
    return this.authService.getMyPermissions(user.membershipId);
  }

  @Get('sessions')
  async sessions(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.listSessions(user.userId, user.sessionId);
  }

  @Delete('sessions/:id')
  async revokeSession(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') sessionId: string,
  ) {
    const revoked = await this.authService.logout(sessionId, user.userId);
    return {
      message: revoked ? 'Session revoked' : 'Session not found',
    };
  }

  private setRefreshCookie(
    res: Response,
    refreshToken: string,
    rememberMe: boolean,
  ): void {
    res.cookie(
      REFRESH_TOKEN_COOKIE,
      refreshToken,
      getRefreshTokenCookieOptions(rememberMe),
    );
  }

  private toAuthResponse(result: Awaited<ReturnType<AuthService['login']>>) {
    return {
      user: result.user,
      tenant: result.tenant,
      accessToken: result.tokens.accessToken,
      refreshToken: result.tokens.refreshToken,
      expiresIn: result.tokens.expiresIn,
      sessionId: result.sessionId,
    };
  }
}
