import { TENANT_SCOPED_MODELS } from '@saas/constants';
import { applyTenantScopeToArgs, TenantContext } from '@saas/utils';
import { Prisma } from '../../generated/prisma/client';

export function createTenantScopingExtension() {
  return Prisma.defineExtension({
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          const ctx = TenantContext.get();
          const tenantId = ctx?.tenantId;

          if (!tenantId || ctx?.bypass || !TENANT_SCOPED_MODELS.has(model)) {
            return query(args);
          }

          const scopedArgs = applyTenantScopeToArgs(
            operation,
            args as Record<string, unknown>,
            tenantId,
          );

          return query(scopedArgs);
        },
      },
    },
  });
}
