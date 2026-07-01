import { TENANT_ID_FIELD } from '@saas/constants';

type RecordLike = Record<string, unknown>;

function isRecord(value: unknown): value is RecordLike {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function mergeTenantIntoWhere(where: unknown, tenantId: string): RecordLike {
  const base = isRecord(where) ? { ...where } : {};
  return { ...base, [TENANT_ID_FIELD]: tenantId };
}

function injectTenantIntoData(data: unknown, tenantId: string): unknown {
  if (Array.isArray(data)) {
    return data.map((item) => injectTenantIntoData(item, tenantId));
  }

  if (!isRecord(data)) {
    return { [TENANT_ID_FIELD]: tenantId };
  }

  if (TENANT_ID_FIELD in data) {
    return data;
  }

  return { ...data, [TENANT_ID_FIELD]: tenantId };
}

export function applyTenantScopeToArgs(
  operation: string,
  args: RecordLike,
  tenantId: string,
): RecordLike {
  const nextArgs = { ...args };

  if (
    [
      'findMany',
      'findFirst',
      'findUnique',
      'count',
      'aggregate',
      'groupBy',
      'update',
      'updateMany',
      'delete',
      'deleteMany',
    ].includes(operation)
  ) {
    nextArgs['where'] = mergeTenantIntoWhere(nextArgs['where'], tenantId);
  }

  if (['create', 'createMany', 'upsert'].includes(operation)) {
    if (nextArgs['data'] !== undefined) {
      nextArgs['data'] = injectTenantIntoData(nextArgs['data'], tenantId);
    }
    if (operation === 'upsert') {
      nextArgs['create'] = injectTenantIntoData(nextArgs['create'], tenantId);
      if (nextArgs['where'] !== undefined) {
        nextArgs['where'] = mergeTenantIntoWhere(nextArgs['where'], tenantId);
      }
    }
  }

  return nextArgs;
}
