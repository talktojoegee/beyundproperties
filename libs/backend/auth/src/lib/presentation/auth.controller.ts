import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UnauthorizedException,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import { Public, ZodBody } from '@saas/backend-core';
import { SkipTenant } from '@saas/tenancy/decorators';
import {
  forgotPasswordSchema,
  loginSchema,
  refreshTokenSchema,
  registerApiSchema,
  resendVerificationSchema,
  toRegisterInput,
  resetPasswordSchema,
  changePasswordSchema,
  verifyEmailSchema,
  updateUiPreferencesSchema,
} from '@saas/validation';
import { Request, Response } from 'express';
import { AuthService } from '../application/auth.service';
import {
  UploadedWallpaperFile,
  UserPreferencesService,
} from '../application/user-preferences.service';
import { OAuthService } from '../application/oauth.service';
import { parseOAuthProvider } from '../application/oauth-state.util';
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
  constructor(
    private readonly authService: AuthService,
    private readonly oauthService: OAuthService,
    private readonly preferences: UserPreferencesService,
  ) {}

  @Public()
  @Get('register-config')
  getRegisterConfig() {
    return this.authService.getRegisterConfig();
  }

  @Public()
  @Post('register')
  async register(
    @Body(ZodBody(registerApiSchema))
    body: ReturnType<typeof registerApiSchema.parse>,
    @RequestContext() context: AuthContext,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.authService.assertPublicRegistrationAllowed(body);
    const result = await this.authService.register(
      toRegisterInput(body),
      context,
    );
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
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('forgot-password')
  async forgotPassword(
    @Body(ZodBody(forgotPasswordSchema))
    body: ReturnType<typeof forgotPasswordSchema.parse>,
  ) {
    return this.authService.forgotPassword(body);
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

  @Patch('me/preferences')
  async updatePreferences(
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(updateUiPreferencesSchema))
    body: ReturnType<typeof updateUiPreferencesSchema.parse>,
  ) {
    const uiPreferences = await this.preferences.updatePreferences(
      user.userId,
      body,
    );
    return { uiPreferences };
  }

  @Post('me/wallpaper')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  async uploadWallpaper(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file: UploadedWallpaperFile,
  ) {
    const uiPreferences = await this.preferences.uploadWallpaper(
      user.userId,
      file,
    );
    return { uiPreferences };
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

  @Public()
  @Get('oauth/:provider')
  async oauthStart(
    @Param('provider') providerParam: string,
    @Query('intent') intentParam: string | undefined,
    @Res() res: Response,
  ) {
    const provider = parseOAuthProvider(providerParam);
    if (!provider) {
      return this.redirectOAuthError(res, 'Unsupported sign-in provider.');
    }

    try {
      const intent = intentParam === 'signup' ? 'signup' : 'signin';
      const { url, stateCookie } = this.oauthService.startAuthorization(
        provider,
        intent,
      );

      res.cookie(stateCookie.name, stateCookie.value, {
        httpOnly: true,
        secure: process.env['NODE_ENV'] === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 10 * 60 * 1000,
      });
      return res.redirect(url);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'OAuth sign-in failed.';
      return this.redirectOAuthError(res, message);
    }
  }

  @Public()
  @Get('oauth/:provider/callback')
  async oauthCallback(
    @Param('provider') providerParam: string,
    @Query('code') code: string | undefined,
    @Query('state') state: string | undefined,
    @Query('error') oauthError: string | undefined,
    @Req() req: Request,
    @RequestContext() context: AuthContext,
    @Res() res: Response,
  ) {
    res.clearCookie(this.oauthService.getStateCookieName(), { path: '/' });

    if (oauthError) {
      return this.redirectOAuthError(
        res,
        'Sign-in was cancelled. Please try again.',
      );
    }

    const provider = parseOAuthProvider(providerParam);
    if (!provider) {
      return this.redirectOAuthError(res, 'Unsupported sign-in provider.');
    }

    try {
      const result = await this.oauthService.handleCallback(
        provider,
        code,
        state,
        req.cookies?.[this.oauthService.getStateCookieName()],
        context,
      );
      this.setRefreshCookie(res, result.tokens.refreshToken, true);
      return res.redirect(this.getOAuthSuccessUrl());
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'OAuth sign-in failed.';
      return this.redirectOAuthError(res, message);
    }
  }

  private getAppUrl(): string {
    return process.env['APP_URL'] ?? 'http://localhost:4300';
  }

  private getOAuthSuccessUrl(): string {
    return `${this.getAppUrl()}/oauth/callback`;
  }

  private redirectOAuthError(res: Response, message: string) {
    const url = new URL(`${this.getAppUrl()}/oauth/callback`);
    url.searchParams.set('error', message);
    return res.redirect(url.toString());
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
