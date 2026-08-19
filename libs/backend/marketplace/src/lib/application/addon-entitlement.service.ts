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
    return this.catalog.isReadableStatus(
      entitlement.status,
      entitlement.trialEndsAt,
      entitlement.graceEndsAt,
    );
  }

  async hasWritableAddon(tenantId: string, slug: string): Promise<boolean> {
    const entitlement = await this.catalog.getTenantAddon(tenantId, slug);
    if (!entitlement) {
      return false;
    }
    return this.catalog.isWritableStatus(
      entitlement.status,
      entitlement.trialEndsAt,
      entitlement.graceEndsAt,
    );
  }

  async describeAddonAccess(tenantId: string, slug: string) {
    const entitlement = await this.catalog.getTenantAddon(tenantId, slug);
    if (!entitlement) {
      return {
        installed: false,
        readable: false,
        writable: false,
        expired: false,
        name: slug,
      };
    }

    const readable = this.catalog.isReadableStatus(
      entitlement.status,
      entitlement.trialEndsAt,
      entitlement.graceEndsAt,
    );
    const writable = this.catalog.isWritableStatus(
      entitlement.status,
      entitlement.trialEndsAt,
      entitlement.graceEndsAt,
    );

    return {
      installed: true,
      readable,
      writable,
      expired: !readable,
      name: entitlement.addon.name,
    };
  }

  async getActiveAddonSlugs(tenantId: string): Promise<string[]> {
    return this.catalog.getActiveAddonSlugs(tenantId);
  }
}
