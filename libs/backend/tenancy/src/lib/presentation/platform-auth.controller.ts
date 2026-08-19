import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import { Public, ZodBody } from '@saas/backend-core';
import { SkipTenant } from '../decorators/tenant.decorators';
import { adminLoginSchema, adminRefreshSchema } from '@saas/validation';
import { PlatformAuthService } from '../services/platform-auth.service';
import { AuthenticatedUser } from '@saas/domain-identity';
import { CurrentUser } from '@saas/auth';
import { Request } from 'express';

@Controller('platform/auth')
@SkipTenant()
export class PlatformAuthController {
  constructor(private readonly auth: PlatformAuthService) {}

  @Public()
  @Post('login')
  login(
    @Body(ZodBody(adminLoginSchema))
    body: ReturnType<typeof adminLoginSchema.parse>,
    @Req() req: Request,
  ) {
    return this.auth.login(body, req);
  }

  @Public()
  @Post('refresh')
  refresh(
    @Body(ZodBody(adminRefreshSchema))
    body: ReturnType<typeof adminRefreshSchema.parse>,
  ) {
    return this.auth.refresh(body.refreshToken);
  }

  @Get('me')
  me(@CurrentUser() user: AuthenticatedUser) {
    return this.auth.me(user.userId);
  }

  @Post('logout')
  logout(@CurrentUser() user: AuthenticatedUser) {
    return this.auth.logout(user.sessionId);
  }
}

