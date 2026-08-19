import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
} from '@nestjs/common';
import { ZodBody } from '@saas/backend-core';
import { CurrentUser } from '@saas/auth';
import { PERMISSIONS } from '@saas/constants';
import { AuthenticatedUser } from '@saas/domain-identity';
import { RequireAdminPermissions } from '@saas/permissions';
import {
  listPlatformTenantsSchema,
  updatePlatformTenantAddonSchema,
  updatePlatformTenantSchema,
} from '@saas/validation';
import { SkipTenant } from '../decorators/tenant.decorators';
import { PlatformTenantsService } from '../services/platform-tenants.service';

@Controller('platform/tenants')
@SkipTenant()
export class PlatformTenantsController {
  constructor(private readonly tenants: PlatformTenantsService) {}

  @Get()
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_TENANTS_READ)
  list(@Query() query: Record<string, string>) {
    return this.tenants.list(listPlatformTenantsSchema.parse(query));
  }

  @Get(':id')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_TENANTS_READ)
  getById(@Param('id', ParseUUIDPipe) id: string) {
    return this.tenants.getById(id);
  }

  @Patch(':id')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_TENANTS_WRITE)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updatePlatformTenantSchema))
    body: ReturnType<typeof updatePlatformTenantSchema.parse>,
  ) {
    return this.tenants.update(id, body);
  }

  @Patch(':id/addons/:slug')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_TENANTS_WRITE)
  manageAddon(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('slug') slug: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(updatePlatformTenantAddonSchema))
    body: ReturnType<typeof updatePlatformTenantAddonSchema.parse>,
  ) {
    return this.tenants.manageAddon(id, slug, body, {
      userId: user.userId,
      email: user.email,
    });
  }
}
