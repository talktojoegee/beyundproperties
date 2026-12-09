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
import { RequireAnyPermission, RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import {
  createPropertyCategoryOptionSchema,
  createPropertyKindOptionSchema,
  listPropertyCategoryOptionsSchema,
  listPropertyKindOptionsSchema,
  updatePropertyCategoryOptionSchema,
  updatePropertyKindOptionSchema,
} from '@saas/validation';
import { PropertyCategoryOptionService } from '../application/property-category-option.service';
import { PropertyKindOptionService } from '../application/property-kind-option.service';

@Controller('property-kind-options')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.PROPERTY_SETTINGS)
export class PropertyKindOptionsController {
  constructor(private readonly kinds: PropertyKindOptionService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  list(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.kinds.list(
      tenant.tenantId!,
      listPropertyKindOptionsSchema.parse(query),
    );
  }

  @Get('all')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  listAll(@CurrentTenant() tenant: TenantContextData) {
    return this.kinds.listAll(tenant.tenantId!);
  }

  @Post()
  @RequireAnyPermission(
    PERMISSIONS.PROPERTY_CREATE,
    PERMISSIONS.PROPERTY_UPDATE,
  )
  create(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createPropertyKindOptionSchema))
    body: ReturnType<typeof createPropertyKindOptionSchema.parse>,
  ) {
    return this.kinds.create(tenant.tenantId!, body);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  update(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updatePropertyKindOptionSchema))
    body: ReturnType<typeof updatePropertyKindOptionSchema.parse>,
  ) {
    return this.kinds.update(tenant.tenantId!, id, body);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  remove(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.kinds.remove(tenant.tenantId!, id);
  }
}

@Controller('property-category-options')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.PROPERTY_SETTINGS)
export class PropertyCategoryOptionsController {
  constructor(private readonly categories: PropertyCategoryOptionService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  list(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.categories.list(
      tenant.tenantId!,
      listPropertyCategoryOptionsSchema.parse(query),
    );
  }

  @Get('all')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  listAll(@CurrentTenant() tenant: TenantContextData) {
    return this.categories.listAll(tenant.tenantId!);
  }

  @Post()
  @RequireAnyPermission(
    PERMISSIONS.PROPERTY_CREATE,
    PERMISSIONS.PROPERTY_UPDATE,
  )
  create(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createPropertyCategoryOptionSchema))
    body: ReturnType<typeof createPropertyCategoryOptionSchema.parse>,
  ) {
    return this.categories.create(tenant.tenantId!, body);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  update(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updatePropertyCategoryOptionSchema))
    body: ReturnType<typeof updatePropertyCategoryOptionSchema.parse>,
  ) {
    return this.categories.update(tenant.tenantId!, id, body);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  remove(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.categories.remove(tenant.tenantId!, id);
  }
}
