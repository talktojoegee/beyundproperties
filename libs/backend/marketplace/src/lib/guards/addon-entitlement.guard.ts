import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { TenantContext } from '@saas/utils';
import { AddonEntitlementService } from '../application/addon-entitlement.service';
import {
  ADDON_KEY,
  ADDON_WRITE_KEY,
} from '../decorators/require-addon.decorator';

@Injectable()
export class AddonEntitlementGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly entitlement: AddonEntitlementService,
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

    const access = await this.entitlement.describeAddonAccess(tenantId, slug);
    const allowed = writeSlug ? access.writable : access.readable;

    if (!allowed) {
      if (access.expired) {
        throw new ForbiddenException(
          `Your ${access.name} subscription has expired. Renew it from Billing to continue.`,
        );
      }
      throw new ForbiddenException(`Addon "${slug}" is not available`);
    }

    return true;
  }
}
