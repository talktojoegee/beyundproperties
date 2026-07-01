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
import { ADDON_SLUGS } from '@saas/constants';
import { RequireAddon } from '@saas/marketplace';
import { RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import {
  createCrmLocationSchema,
  listCrmLocationsSchema,
  updateCrmLocationSchema,
} from '@saas/validation';
import { CRM_PERMISSIONS } from '../crm.addon';
import { CrmLocationService } from '../application/crm-location.service';

@Controller('crm/locations')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.CRM)
export class CrmLocationsController {
  constructor(private readonly locations: CrmLocationService) {}

  @Get()
  @RequirePermissions(CRM_PERMISSIONS.READ)
  list(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listCrmLocationsSchema.parse(query);
    return this.locations.list(tenant.tenantId!, parsed);
  }

  @Get(':id')
  @RequirePermissions(CRM_PERMISSIONS.READ)
  getById(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.locations.getById(tenant.tenantId!, id);
  }

  @Post()
  @RequirePermissions(CRM_PERMISSIONS.CREATE)
  create(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createCrmLocationSchema))
    body: ReturnType<typeof createCrmLocationSchema.parse>,
  ) {
    return this.locations.create(tenant.tenantId!, body);
  }

  @Patch(':id')
  @RequirePermissions(CRM_PERMISSIONS.UPDATE)
  update(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateCrmLocationSchema))
    body: ReturnType<typeof updateCrmLocationSchema.parse>,
  ) {
    return this.locations.update(tenant.tenantId!, id, body);
  }

  @Delete(':id')
  @RequirePermissions(CRM_PERMISSIONS.DELETE)
  remove(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.locations.remove(tenant.tenantId!, id);
  }
}
