import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { CurrentUser } from '@saas/auth';
import { ZodBody } from '@saas/backend-core';
import { PERMISSIONS } from '@saas/constants';
import { AuthenticatedUser } from '@saas/domain-identity';
import { RequireAdminPermissions } from '@saas/permissions';
import {
  changePlatformAdminPasswordSchema,
  createPlatformAdminSchema,
  listPlatformAdminActivitySchema,
  listPlatformAdminsSchema,
  updatePlatformAdminSchema,
} from '@saas/validation';
import { Request } from 'express';
import { SkipTenant } from '../decorators/tenant.decorators';
import { PlatformAdminsService } from '../services/platform-admins.service';

@Controller('platform/admins')
@SkipTenant()
export class PlatformAdminsController {
  constructor(private readonly admins: PlatformAdminsService) {}

  @Get('roles')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_ADMINS_READ)
  listRoles() {
    return this.admins.listRoles();
  }

  @Get()
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_ADMINS_READ)
  list(@Query() query: Record<string, string>) {
    return this.admins.list(listPlatformAdminsSchema.parse(query));
  }

  @Get(':id/detail')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_ADMINS_READ)
  getDetail(@Param('id', ParseUUIDPipe) id: string) {
    return this.admins.getDetail(id);
  }

  @Get(':id/activity')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_ADMINS_READ)
  listActivity(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: Record<string, string>,
  ) {
    return this.admins.listActivity(
      id,
      listPlatformAdminActivitySchema.parse(query),
    );
  }

  @Get(':id')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_ADMINS_READ)
  getById(@Param('id', ParseUUIDPipe) id: string) {
    return this.admins.getById(id);
  }

  @Post()
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_ADMINS_WRITE)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(createPlatformAdminSchema))
    body: ReturnType<typeof createPlatformAdminSchema.parse>,
  ) {
    return this.admins.create(body, user.userId);
  }

  @Post(':id/password')
  changePassword(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(changePlatformAdminPasswordSchema))
    body: ReturnType<typeof changePlatformAdminPasswordSchema.parse>,
    @Req() req: Request,
  ) {
    return this.admins.changePassword(id, body, user.userId, req.ip);
  }

  @Post(':id/revoke-sessions')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_ADMINS_WRITE)
  revokeSessions(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
  ) {
    return this.admins.revokeSessions(id, user.userId, req.ip);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(updatePlatformAdminSchema))
    body: ReturnType<typeof updatePlatformAdminSchema.parse>,
  ) {
    return this.admins.update(id, body, user.userId);
  }
}
