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
  assignPropertyEstatePropertiesSchema,
  createPropertyEstateSchema,
  listPropertyEstatesSchema,
  updatePropertyEstateSchema,
} from '@saas/validation';
import { PropertyEstateService } from '../application/property-estate.service';

@Controller('properties/estates')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.PROPERTIES)
export class PropertyEstatesController {
  constructor(private readonly estates: PropertyEstateService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  list(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listPropertyEstatesSchema.parse(query);
    return this.estates.list(tenant.tenantId!, parsed);
  }

  @Get('all')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  listAll(@CurrentTenant() tenant: TenantContextData) {
    return this.estates.listAll(tenant.tenantId!);
  }

  @Get(':id/overview')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  getOverview(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.estates.getOverview(tenant.tenantId!, id);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  getById(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.estates.getById(tenant.tenantId!, id);
  }

  @Post()
  @RequirePermissions(PERMISSIONS.PROPERTY_CREATE)
  create(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createPropertyEstateSchema))
    body: ReturnType<typeof createPropertyEstateSchema.parse>,
  ) {
    return this.estates.create(tenant.tenantId!, body);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  update(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updatePropertyEstateSchema))
    body: ReturnType<typeof updatePropertyEstateSchema.parse>,
  ) {
    return this.estates.update(tenant.tenantId!, id, body);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.PROPERTY_DELETE)
  remove(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.estates.remove(tenant.tenantId!, id);
  }

  @Post(':id/properties')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  assignProperties(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(assignPropertyEstatePropertiesSchema))
    body: ReturnType<typeof assignPropertyEstatePropertiesSchema.parse>,
  ) {
    return this.estates.assignProperties(tenant.tenantId!, id, body);
  }

  @Delete(':id/properties/:propertyId')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  unassignProperty(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('propertyId', ParseUUIDPipe) propertyId: string,
  ) {
    return this.estates.unassignProperty(tenant.tenantId!, id, propertyId);
  }
}
