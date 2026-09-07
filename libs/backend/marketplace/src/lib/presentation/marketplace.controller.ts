import { Body, Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { ZodBody } from '@saas/backend-core';
import { PERMISSIONS, isReadableAddonEntitlement } from '@saas/constants';
import { RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy/decorators';
import { TenantContextData } from '@saas/utils';
import { installAddonSchema } from '@saas/validation';
import { AddonCatalogService } from '../application/addon-catalog.service';
import { AddonLifecycleService } from '../application/addon-lifecycle.service';
import { AddonRegistryService } from '../application/addon-registry.service';

@Controller('marketplace')
@RequireTenant()
export class MarketplaceController {
  constructor(
    private readonly catalog: AddonCatalogService,
    private readonly lifecycle: AddonLifecycleService,
    private readonly registryService: AddonRegistryService,
  ) {}

  @Get('addons')
  @RequirePermissions(PERMISSIONS.MARKETPLACE_READ)
  listCatalog() {
    return this.catalog.listCatalog();
  }

  @Get('addons/:slug')
  @RequirePermissions(PERMISSIONS.MARKETPLACE_READ)
  getAddon(@Param('slug') slug: string) {
    return this.catalog.getCatalogItem(slug);
  }

  @Get('installed')
  @RequirePermissions(PERMISSIONS.MARKETPLACE_READ)
  async listInstalled(@CurrentTenant() tenant: TenantContextData) {
    await this.lifecycle.ensureCoreAddonsForTenant(tenant.tenantId!);
    return this.catalog.listTenantAddons(tenant.tenantId!);
  }

  @Get('registry')
  @RequirePermissions(PERMISSIONS.MARKETPLACE_READ)
  async getRegistry(@CurrentTenant() tenant: TenantContextData) {
    await this.lifecycle.ensureCoreAddonsForTenant(tenant.tenantId!);
    await this.lifecycle.syncActiveAddonPermissions(tenant.tenantId!);

    const installed = await this.catalog.listTenantAddons(tenant.tenantId!);
    const activeSlugs = new Set(
      installed
        .filter((item) =>
          isReadableAddonEntitlement({
            status: item.status,
            trialEndsAt: item.trialEndsAt,
            graceEndsAt: item.graceEndsAt,
            currentPeriodEnd: item.currentPeriodEnd,
          }),
        )
        .map((item) => item.addonSlug),
    );
    const catalogBySlug = new Map(
      (await this.catalog.listCatalog()).map((addon) => [addon.slug, addon]),
    );

    return this.registryService.buildRegistrySnapshot(
      activeSlugs,
      catalogBySlug,
    );
  }

  @Post('addons/:slug/install')
  @RequirePermissions(PERMISSIONS.TENANT_READ)
  install(
    @CurrentTenant() tenant: TenantContextData,
    @Param('slug') slug: string,
    @Body(ZodBody(installAddonSchema))
    body: ReturnType<typeof installAddonSchema.parse>,
  ) {
    return this.lifecycle.install(tenant.tenantId!, slug, body);
  }

  @Post('addons/:slug/trial')
  @RequirePermissions(PERMISSIONS.TENANT_READ)
  startTrial(
    @CurrentTenant() tenant: TenantContextData,
    @Param('slug') slug: string,
  ) {
    return this.lifecycle.startTrial(tenant.tenantId!, slug);
  }

  @Post('addons/:slug/activate')
  @RequirePermissions(PERMISSIONS.TENANT_READ)
  activate(
    @CurrentTenant() tenant: TenantContextData,
    @Param('slug') slug: string,
  ) {
    return this.lifecycle.activate(tenant.tenantId!, slug);
  }

  @Post('addons/:slug/deactivate')
  @RequirePermissions(PERMISSIONS.TENANT_READ)
  deactivate(
    @CurrentTenant() tenant: TenantContextData,
    @Param('slug') slug: string,
  ) {
    return this.lifecycle.deactivate(tenant.tenantId!, slug);
  }

  @Delete('addons/:slug')
  @RequirePermissions(PERMISSIONS.ADDON_MANAGE)
  uninstall(
    @CurrentTenant() tenant: TenantContextData,
    @Param('slug') slug: string,
  ) {
    return this.lifecycle.uninstall(tenant.tenantId!, slug);
  }
}
