import { Body, Controller, Get, Patch } from '@nestjs/common';
import { ZodBody } from '@saas/backend-core';
import { PERMISSIONS } from '@saas/constants';
import { RequireAdminPermissions } from '@saas/permissions';
import { updatePlatformEnvSectionSchema } from '@saas/validation';
import { SkipTenant } from '../decorators/tenant.decorators';
import { PlatformEnvConfigService } from '../services/platform-env-config.service';

@Controller('platform/env-config')
@SkipTenant()
export class PlatformEnvConfigController {
  constructor(private readonly envConfig: PlatformEnvConfigService) {}

  @Get()
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_TENANTS_READ)
  list() {
    return this.envConfig.listSections();
  }

  @Patch()
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_TENANTS_WRITE)
  update(
    @Body(ZodBody(updatePlatformEnvSectionSchema))
    body: ReturnType<typeof updatePlatformEnvSectionSchema.parse>,
  ) {
    return this.envConfig.updateSection(body);
  }
}
