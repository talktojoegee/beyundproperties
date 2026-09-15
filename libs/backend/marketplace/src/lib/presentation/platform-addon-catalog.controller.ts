import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { Public, ZodBody } from '@saas/backend-core';
import { PERMISSIONS } from '@saas/constants';
import { RequireAdminPermissions } from '@saas/permissions';
import { SkipTenant } from '@saas/tenancy/decorators';
import {
  listPlatformAddonCatalogSchema,
  updateAddonPricingSchema,
} from '@saas/validation';
import { AddonCatalogService } from '../application/addon-catalog.service';

@Controller('platform/addons')
@SkipTenant()
export class PlatformAddonCatalogController {
  constructor(private readonly catalog: AddonCatalogService) {}

  @Get('public')
  @Public()
  listPublicPricing() {
    return this.catalog.listPublicPricing();
  }

  @Get('overview')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_ADDON_CATALOG_READ)
  overview() {
    return this.catalog.adminCatalogOverview();
  }

  @Get('catalog')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_ADDON_CATALOG_READ)
  listCatalog(@Query() query: Record<string, string>) {
    return this.catalog.listAdminCatalogPage(
      listPlatformAddonCatalogSchema.parse(query),
    );
  }

  @Get()
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_ADDON_CATALOG_READ)
  list() {
    return this.catalog.listAdminCatalog();
  }

  @Patch(':slug/pricing')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_ADDON_CATALOG_WRITE)
  updatePricing(
    @Param('slug') slug: string,
    @Body(ZodBody(updateAddonPricingSchema))
    body: ReturnType<typeof updateAddonPricingSchema.parse>,
  ) {
    return this.catalog.updatePricing(slug, body);
  }
}
