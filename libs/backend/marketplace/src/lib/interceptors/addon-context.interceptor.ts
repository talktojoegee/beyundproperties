import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { TenantContext } from '@saas/utils';
import { Observable, from, switchMap } from 'rxjs';
import { AddonEntitlementService } from '../application/addon-entitlement.service';

@Injectable()
export class AddonContextInterceptor implements NestInterceptor {
  constructor(private readonly entitlement: AddonEntitlementService) {}

  intercept(
    _context: ExecutionContext,
    next: CallHandler,
  ): Observable<unknown> {
    const tenantId = TenantContext.tenantId;
    if (!tenantId) {
      return next.handle();
    }

    return from(this.entitlement.getActiveAddonSlugs(tenantId)).pipe(
      switchMap((addons) => {
        TenantContext.patch({ addons });
        return next.handle();
      }),
    );
  }
}
