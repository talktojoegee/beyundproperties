import { Injectable, NestMiddleware } from '@nestjs/common';
import { TenantContext } from '@saas/utils';
import { NextFunction, Request, Response } from 'express';
import { AddonEntitlementService } from '../application/addon-entitlement.service';

@Injectable()
export class AddonContextMiddleware implements NestMiddleware {
  constructor(private readonly entitlement: AddonEntitlementService) {}

  use(req: Request, res: Response, next: NextFunction): void {
    const tenantId = TenantContext.tenantId;
    if (!tenantId) {
      next();
      return;
    }

    this.entitlement
      .getActiveAddonSlugs(tenantId)
      .then((addons) => {
        TenantContext.patch({ addons });
        next();
      })
      .catch(next);
  }
}
