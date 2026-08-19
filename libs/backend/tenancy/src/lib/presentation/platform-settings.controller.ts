import { Body, Controller, Get, Patch } from '@nestjs/common';
import { Public, ZodBody } from '@saas/backend-core';
import { PERMISSIONS } from '@saas/constants';
import { RequireAdminPermissions } from '@saas/permissions';
import { updatePlatformSettingsSchema } from '@saas/validation';
import { SkipTenant } from '../decorators/tenant.decorators';
import { PlatformSettingsService } from '../services/platform-settings.service';

@Controller('platform/settings')
@SkipTenant()
export class PlatformSettingsController {
  constructor(private readonly settings: PlatformSettingsService) {}

  @Public()
  @Get()
  get() {
    return this.settings.get();
  }

  @Patch()
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_TENANTS_WRITE)
  update(
    @Body(ZodBody(updatePlatformSettingsSchema))
    body: ReturnType<typeof updatePlatformSettingsSchema.parse>,
  ) {
    return this.settings.update(body);
  }
}
