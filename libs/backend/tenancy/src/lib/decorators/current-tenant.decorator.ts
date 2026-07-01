import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { TenantContextData, TenantContext } from '@saas/utils';

export const CurrentTenant = createParamDecorator(
  (_data: unknown, _ctx: ExecutionContext): TenantContextData => {
    return TenantContext.getOrThrow();
  },
);
