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
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ZodBody } from '@saas/backend-core';
import {
  ADDON_SLUGS,
  MAX_PROPERTY_IMAGES,
  PERMISSIONS,
  PROPERTY_IMPORT_COLUMNS,
  PROPERTY_IMPORT_EXAMPLE,
} from '@saas/constants';
import { RequireAddon } from '@saas/marketplace';
import { RequireAnyPermission, RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import {
  bulkImportPropertiesSchema,
  createBuildingSchema,
  createOwnerSchema,
  createPropertySchema,
  createUnitSchema,
  linkPropertyOwnerSchema,
  listPropertiesSchema,
  listOwnersSchema,
  listBuildingsSchema,
  listUnitsSchema,
  updateOwnerSchema,
  updatePropertySchema,
  updateUnitSchema,
} from '@saas/validation';
import { PropertyService } from '../application/property.service';
import { UploadedImageFile } from '../application/property-image.service';

@Controller('properties')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.PROPERTIES)
export class PropertiesController {
  constructor(private readonly properties: PropertyService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  list(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listPropertiesSchema.parse(query);
    return this.properties.list(tenant.tenantId!, parsed);
  }

  @Get('stats')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  stats(@CurrentTenant() tenant: TenantContextData) {
    return this.properties.getStatusStats(tenant.tenantId!);
  }

  @Get('next-code')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  getNextCode(@CurrentTenant() tenant: TenantContextData) {
    return this.properties.getNextPropertyCode(tenant.tenantId!);
  }

  @Get('import/template')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  importTemplate() {
    return {
      columns: PROPERTY_IMPORT_COLUMNS,
      example: PROPERTY_IMPORT_EXAMPLE,
      csv: [
        PROPERTY_IMPORT_COLUMNS.join(','),
        PROPERTY_IMPORT_EXAMPLE.join(','),
      ].join('\n'),
    };
  }

  @Post('import')
  @RequirePermissions(PERMISSIONS.PROPERTY_CREATE)
  bulkImport(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(bulkImportPropertiesSchema))
    body: ReturnType<typeof bulkImportPropertiesSchema.parse>,
  ) {
    return this.properties.bulkImport(tenant.tenantId!, body.rows);
  }

  @Post()
  @RequirePermissions(PERMISSIONS.PROPERTY_CREATE)
  create(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createPropertySchema))
    body: ReturnType<typeof createPropertySchema.parse>,
  ) {
    return this.properties.create(tenant.tenantId!, body);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  getById(@CurrentTenant() tenant: TenantContextData, @Param('id') id: string) {
    return this.properties.getById(tenant.tenantId!, id);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  update(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updatePropertySchema))
    body: ReturnType<typeof updatePropertySchema.parse>,
  ) {
    return this.properties.update(tenant.tenantId!, id, body);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.PROPERTY_DELETE)
  remove(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.properties.remove(tenant.tenantId!, id);
  }

  @Post(':id/images')
  @RequireAnyPermission(
    PERMISSIONS.PROPERTY_UPDATE,
    PERMISSIONS.PROPERTY_CREATE,
  )
  @UseInterceptors(
    FilesInterceptor('images', MAX_PROPERTY_IMAGES, {
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  uploadImages(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFiles() files: UploadedImageFile[],
  ) {
    return this.properties.uploadImages(tenant.tenantId!, id, files ?? []);
  }

  @Get(':id/buildings')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  listBuildings(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) propertyId: string,
  ) {
    return this.properties.listBuildings(tenant.tenantId!, propertyId);
  }

  @Post(':id/buildings')
  @RequirePermissions(PERMISSIONS.PROPERTY_CREATE)
  createBuilding(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) propertyId: string,
    @Body(ZodBody(createBuildingSchema))
    body: ReturnType<typeof createBuildingSchema.parse>,
  ) {
    return this.properties.createBuilding(tenant.tenantId!, propertyId, body);
  }

  @Post(':id/owners')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  linkOwner(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) propertyId: string,
    @Body(ZodBody(linkPropertyOwnerSchema))
    body: ReturnType<typeof linkPropertyOwnerSchema.parse>,
  ) {
    return this.properties.linkOwner(tenant.tenantId!, propertyId, body);
  }
}

@Controller('buildings')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.PROPERTIES)
export class BuildingsController {
  constructor(private readonly properties: PropertyService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  list(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listBuildingsSchema.parse(query);
    return this.properties.listTenantBuildings(tenant.tenantId!, parsed);
  }

  @Get(':id/units')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  listUnits(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') buildingId: string,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listUnitsSchema.parse(query);
    return this.properties.listUnits(tenant.tenantId!, buildingId, parsed);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  get(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') buildingId: string,
  ) {
    return this.properties.getBuilding(tenant.tenantId!, buildingId);
  }

  @Post(':id/units')
  @RequirePermissions(PERMISSIONS.PROPERTY_CREATE)
  createUnit(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') buildingId: string,
    @Body(ZodBody(createUnitSchema))
    body: ReturnType<typeof createUnitSchema.parse>,
  ) {
    return this.properties.createUnit(tenant.tenantId!, buildingId, body);
  }
}

@Controller('units')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.PROPERTIES)
export class UnitsController {
  constructor(private readonly properties: PropertyService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  list(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listUnitsSchema.parse(query);
    return this.properties.listTenantUnits(tenant.tenantId!, parsed);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  get(@CurrentTenant() tenant: TenantContextData, @Param('id') unitId: string) {
    return this.properties.getUnit(tenant.tenantId!, unitId);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  update(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') unitId: string,
    @Body(ZodBody(updateUnitSchema))
    body: ReturnType<typeof updateUnitSchema.parse>,
  ) {
    return this.properties.updateUnit(tenant.tenantId!, unitId, body);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.PROPERTY_DELETE)
  remove(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') unitId: string,
  ) {
    return this.properties.removeUnit(tenant.tenantId!, unitId);
  }
}

@Controller('owners')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.OWNERSHIP)
export class OwnersController {
  constructor(private readonly properties: PropertyService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  list(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listOwnersSchema.parse(query);
    return this.properties.listOwners(tenant.tenantId!, parsed);
  }

  @Post()
  @RequirePermissions(PERMISSIONS.PROPERTY_CREATE)
  create(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createOwnerSchema))
    body: ReturnType<typeof createOwnerSchema.parse>,
  ) {
    return this.properties.createOwner(tenant.tenantId!, body);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  getById(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.properties.getOwner(tenant.tenantId!, id);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  update(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateOwnerSchema))
    body: ReturnType<typeof updateOwnerSchema.parse>,
  ) {
    return this.properties.updateOwner(tenant.tenantId!, id, body);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.PROPERTY_DELETE)
  remove(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.properties.deleteOwner(tenant.tenantId!, id);
  }
}
