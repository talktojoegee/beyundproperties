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
import { ZodBody } from '@saas/backend-core';
import { PERMISSIONS } from '@saas/constants';
import { RequirePermissions } from '@saas/permissions/decorators';
import { CurrentTenant } from '../decorators/current-tenant.decorator';
import { RequireTenant } from '../decorators/tenant.decorators';
import {
  parseTenantAssetType,
  TenantAssetService,
  UploadedTenantAssetFile,
} from '../services/tenant-asset.service';
import { TenantService } from '../services/tenant.service';
import { TenantContextData } from '@saas/utils';
import { updateTenantSettingsSchema } from '@saas/validation';

@Controller('tenant')
@RequireTenant()
export class TenantController {
  constructor(
    private readonly tenants: TenantService,
    private readonly tenantAssets: TenantAssetService,
  ) {}

  @Get()
  @RequirePermissions(PERMISSIONS.TENANT_READ)
  getCurrent(@CurrentTenant() tenant: TenantContextData) {
    return {
      id: tenant.tenantId,
      slug: tenant.slug,
      name: tenant.name,
      status: tenant.status,
      branding: tenant.branding,
    };
  }

  @Get('settings')
  @RequirePermissions(PERMISSIONS.TENANT_READ)
  getSettings(@CurrentTenant() tenant: TenantContextData) {
    return this.tenants.getSettings(tenant.tenantId!);
  }

  @Patch('settings')
  @RequirePermissions(PERMISSIONS.TENANT_UPDATE)
  updateSettings(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(updateTenantSettingsSchema))
    body: ReturnType<typeof updateTenantSettingsSchema.parse>,
  ) {
    return this.tenants.updateSettings(tenant.tenantId!, body);
  }

  @Post('settings/assets/:assetType')
  @RequirePermissions(PERMISSIONS.TENANT_UPDATE)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  uploadAsset(
    @CurrentTenant() tenant: TenantContextData,
    @Param('assetType') assetType: string,
    @UploadedFile() file: UploadedTenantAssetFile,
  ) {
    return this.tenantAssets.upload(
      tenant.tenantId!,
      parseTenantAssetType(assetType),
      file,
    );
  }
}
