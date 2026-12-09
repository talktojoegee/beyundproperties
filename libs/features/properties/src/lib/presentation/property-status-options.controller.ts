import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ZodBody } from '@saas/backend-core';
import { ADDON_SLUGS, PERMISSIONS } from '@saas/constants';
import { RequireAddon } from '@saas/marketplace';
import { RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import {
  createPropertyStatusOptionSchema,
  listPropertyStatusOptionsSchema,
  updatePropertyStatusOptionSchema,
} from '@saas/validation';
import { PropertyStatusOptionService } from '../application/property-status-option.service';

@Controller('property-status-options')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.PROPERTY_SETTINGS)
export class PropertyStatusOptionsController {
  constructor(private readonly statusOptions: PropertyStatusOptionService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  list(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listPropertyStatusOptionsSchema.parse(query);
    return this.statusOptions.list(tenant.tenantId!, parsed);
  }

  @Get('all')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  listAll(@CurrentTenant() tenant: TenantContextData) {
    return this.statusOptions.listAll(tenant.tenantId!);
  }

  @Post()
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  create(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createPropertyStatusOptionSchema))
    body: ReturnType<typeof createPropertyStatusOptionSchema.parse>,
  ) {
    return this.statusOptions.create(tenant.tenantId!, body);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  update(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updatePropertyStatusOptionSchema))
    body: ReturnType<typeof updatePropertyStatusOptionSchema.parse>,
  ) {
    return this.statusOptions.update(tenant.tenantId!, id, body);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  remove(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.statusOptions.remove(tenant.tenantId!, id);
  }
}
