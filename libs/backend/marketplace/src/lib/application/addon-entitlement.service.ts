import { Injectable } from '@nestjs/common';
import { AddonCatalogService } from './addon-catalog.service';

@Injectable()
export class AddonEntitlementService {
  constructor(private readonly catalog: AddonCatalogService) {}

  async hasReadableAddon(tenantId: string, slug: string): Promise<boolean> {
    const entitlement = await this.catalog.getTenantAddon(tenantId, slug);
    if (!entitlement) {
      return false;
    }
    return this.catalog.isReadableStatus(entitlement.status);
  }

  async hasWritableAddon(tenantId: string, slug: string): Promise<boolean> {
    const entitlement = await this.catalog.getTenantAddon(tenantId, slug);
    if (!entitlement) {
      return false;
    }
    return this.catalog.isWritableStatus(entitlement.status);
  }

  async getActiveAddonSlugs(tenantId: string): Promise<string[]> {
    return this.catalog.getActiveAddonSlugs(tenantId);
  }
}
