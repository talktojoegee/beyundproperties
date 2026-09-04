import { z } from 'zod';
import { paginationSchema } from './property.schemas';

export const tenantAuditTrailFilterSchema = z.object({
  addonSlug: z.string().min(1).max(64).optional(),
  /** @deprecated Use addonSlug */
  module: z.string().min(1).max(64).optional(),
  action: z.string().max(120).optional(),
  search: z.string().max(200).optional(),
  dateFrom: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  dateTo: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

export const listTenantAuditTrailSchema = paginationSchema
  .merge(tenantAuditTrailFilterSchema)
  .extend({
    limit: z.coerce.number().int().min(1).max(100).default(20),
  });

export const exportTenantAuditTrailSchema = tenantAuditTrailFilterSchema.extend(
  {
    format: z.enum(['pdf', 'xlsx']),
  },
);

export type ListTenantAuditTrailInput = z.infer<
  typeof listTenantAuditTrailSchema
>;
export type ExportTenantAuditTrailInput = z.infer<
  typeof exportTenantAuditTrailSchema
>;
