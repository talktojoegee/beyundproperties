import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Public, ZodBody } from '@saas/backend-core';
import { PERMISSIONS } from '@saas/constants';
import { RequireAdminPermissions } from '@saas/permissions';
import { updatePlatformSettingsSchema } from '@saas/validation';
import { SkipTenant } from '../decorators/tenant.decorators';
import {
  parsePlatformAssetType,
  PlatformAssetService,
  UploadedPlatformAssetFile,
} from '../services/platform-asset.service';
import { PlatformSettingsService } from '../services/platform-settings.service';

@Controller('platform/settings')
@SkipTenant()
export class PlatformSettingsController {
  constructor(
    private readonly settings: PlatformSettingsService,
    private readonly assets: PlatformAssetService,
  ) {}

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

  @Post('assets/:assetType')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_TENANTS_WRITE)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  uploadAsset(
    @Param('assetType') assetType: string,
    @UploadedFile() file: UploadedPlatformAssetFile,
  ) {
    return this.assets.upload(parsePlatformAssetType(assetType), file);
  }
}
