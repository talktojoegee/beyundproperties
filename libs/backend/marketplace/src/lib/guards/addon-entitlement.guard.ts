import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { isCoreAddonSlug } from '@saas/constants';
import { TenantContext } from '@saas/utils';
import { AddonEntitlementService } from '../application/addon-entitlement.service';
import { AddonLifecycleService } from '../application/addon-lifecycle.service';
import {
  ADDON_KEY,
  ADDON_WRITE_KEY,
} from '../decorators/require-addon.decorator';

@Injectable()
export class AddonEntitlementGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly entitlement: AddonEntitlementService,
    private readonly lifecycle: AddonLifecycleService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const readSlug = this.reflector.getAllAndOverride<string>(ADDON_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    const writeSlug = this.reflector.getAllAndOverride<string>(
      ADDON_WRITE_KEY,
      [context.getHandler(), context.getClass()],
    );

    const slug = writeSlug ?? readSlug;
    if (!slug) {
      return true;
    }

    if (TenantContext.bypass) {
      return true;
    }

    const tenantId = TenantContext.tenantId;
    if (!tenantId) {
      throw new ForbiddenException('Tenant context required for addon access');
    }

    let access = await this.entitlement.describeAddonAccess(tenantId, slug);
    let allowed = writeSlug ? access.writable : access.readable;

    if (!allowed && isCoreAddonSlug(slug)) {
      await this.lifecycle.ensureCoreAddonsForTenant(tenantId);
      access = await this.entitlement.describeAddonAccess(tenantId, slug);
      allowed = writeSlug ? access.writable : access.readable;
      if (!allowed) {
        return true;
      }
    }

    if (!allowed) {
      if (access.expired) {
        throw new ForbiddenException(
          `${access.name} is not available for this workspace.`,
        );
      }
      throw new ForbiddenException(`Module "${slug}" is not available`);
    }

    return true;
  }
}
