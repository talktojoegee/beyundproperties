import { z } from 'zod';
import { paginationSchema } from './property.schemas';

export const optionalQueryBoolean = z.preprocess((val) => {
  if (val === undefined || val === null || val === '') {
    return undefined;
  }
  if (val === true || val === 'true' || val === '1') {
    return true;
  }
  if (val === false || val === 'false' || val === '0') {
    return false;
  }
  return undefined;
}, z.boolean().optional());

export const crmContactTypeEnum = z.enum(['lead', 'client', 'vendor', 'other']);

export const crmLeadSourceEnum = z.enum([
  'website',
  'referral',
  'walk_in',
  'social',
  'advertisement',
  'other',
]);

export const crmActivityTypeEnum = z.enum([
  'note',
  'call',
  'email',
  'meeting',
  'task',
]);

export const crmMeansOfIdentificationEnum = z.enum([
  'national_id',
  'drivers_license',
  'international_passport',
  'voters_card',
  'nin_slip',
  'cac_certificate',
  'other',
]);

export const listCrmContactsSchema = paginationSchema.extend({
  type: crmContactTypeEnum.optional(),
});

export const createCrmContactSchema = z.object({
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  email: z.string().email().max(255).optional().or(z.literal('')),
  phone: z.string().max(50).optional(),
  company: z.string().max(255).optional(),
  type: crmContactTypeEnum.optional(),
  notes: z.string().max(10000).optional(),
  meansOfIdentification: crmMeansOfIdentificationEnum.optional(),
  idNumber: z.string().max(100).optional(),
});

export const updateCrmContactSchema = createCrmContactSchema.partial();

export const bulkImportCrmContactRowSchema = z.object({
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  email: z.string().email().max(255).optional().or(z.literal('')),
  phone: z.string().max(50).optional(),
  company: z.string().max(255).optional(),
  type: crmContactTypeEnum.optional(),
  notes: z.string().max(10000).optional(),
});

export const bulkImportCrmContactsSchema = z.object({
  rows: z.array(bulkImportCrmContactRowSchema).min(1).max(500),
});

export const listCrmLeadsSchema = paginationSchema.extend({
  stageId: z.string().uuid().optional(),
  source: crmLeadSourceEnum.optional(),
});

export const listCrmPipelineSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const createCrmLeadSchema = z.object({
  title: z.string().min(1).max(255),
  contactId: z.string().uuid().optional(),
  pipelineStageId: z.string().uuid().optional(),
  propertyId: z.string().uuid().optional(),
  firstName: z.string().max(100).optional(),
  lastName: z.string().max(100).optional(),
  email: z.string().email().max(255).optional().or(z.literal('')),
  phone: z.string().max(50).optional(),
  company: z.string().max(255).optional(),
  source: crmLeadSourceEnum.optional(),
  value: z.preprocess(
    (val) =>
      val === '' || val === null || val === undefined ? undefined : val,
    z.coerce.number().min(0).optional(),
  ),
  notes: z.string().max(10000).optional(),
});

export const updateCrmLeadSchema = createCrmLeadSchema.partial();

export const moveCrmLeadStageSchema = z.object({
  pipelineStageId: z.string().uuid(),
});

export const createCrmPipelineStageSchema = z.object({
  label: z.string().min(1).max(100),
  color: z.string().max(20).optional(),
  sortOrder: z.coerce.number().int().min(0).optional(),
  isDefault: z.boolean().optional(),
});

export const updateCrmPipelineStageSchema =
  createCrmPipelineStageSchema.partial();

export const listCrmPipelineStagesSchema = paginationSchema;

export const createCrmActivitySchema = z.object({
  leadId: z.string().uuid().optional(),
  contactId: z.string().uuid().optional(),
  type: crmActivityTypeEnum.optional(),
  subject: z.string().min(1).max(255),
  body: z.string().max(10000).optional(),
  dueAt: z.string().datetime().optional(),
});

export const updateCrmActivitySchema = createCrmActivitySchema
  .partial()
  .extend({
    completedAt: z.string().datetime().nullable().optional(),
  });

export const listCrmActivitiesSchema = paginationSchema.extend({
  leadId: z.string().uuid().optional(),
  contactId: z.string().uuid().optional(),
  type: crmActivityTypeEnum.optional(),
  linkedTo: z.enum(['lead', 'contact']).optional(),
  dateFrom: z.string().date().optional(),
  dateTo: z.string().date().optional(),
});

export const crmInvoiceStatusEnum = z.enum([
  'draft',
  'sent',
  'partly_paid',
  'paid',
  'overdue',
  'cancelled',
]);

export const crmPaymentStatusEnum = z.enum([
  'pending',
  'completed',
  'failed',
  'refunded',
]);

export const crmPaymentMethodEnum = z.enum([
  'cash',
  'bank_transfer',
  'card',
  'cheque',
  'other',
]);

export const listCrmInvoicesSchema = paginationSchema.extend({
  status: crmInvoiceStatusEnum.optional(),
  leadId: z.string().uuid().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
});

export const crmInvoiceStatsSchema = z.object({
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
});

export const crmInvoiceOverviewSchema = z.object({
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  status: crmInvoiceStatusEnum.optional(),
});

export const createCrmInvoiceLineItemSchema = z.object({
  productId: z.string().uuid().optional(),
  description: z.string().min(1).max(500),
  quantity: z.coerce.number().positive(),
  unitPrice: z.coerce.number().min(0),
  discountAmount: z.coerce.number().min(0).optional(),
  taxAmount: z.coerce.number().min(0).optional(),
});

const createCrmInvoiceBaseSchema = z.object({
  leadId: z.string().uuid().optional(),
  contactId: z.string().uuid().optional(),
  locationId: z.string().uuid().optional(),
  title: z.string().min(1).max(255),
  invoiceDate: z.string().optional(),
  amount: z.coerce.number().min(0).optional(),
  discountAmount: z.coerce.number().min(0).optional(),
  taxAmount: z.coerce.number().min(0).optional(),
  dueDate: z.string().optional(),
  notes: z.string().max(10000).optional(),
  status: crmInvoiceStatusEnum.optional(),
  lineItems: z.array(createCrmInvoiceLineItemSchema).optional(),
});

export const createCrmInvoiceSchema = createCrmInvoiceBaseSchema.refine(
  (value) => (value.lineItems?.length ?? 0) > 0 || value.amount !== undefined,
  { message: 'Provide line items or an invoice amount' },
);

export const updateCrmInvoiceSchema = createCrmInvoiceBaseSchema.partial();

export const listCrmPaymentsSchema = paginationSchema.extend({
  status: crmPaymentStatusEnum.optional(),
  invoiceId: z.string().uuid().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
});

export const crmPaymentStatsSchema = z.object({
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
});

export const createCrmPaymentSchema = z.object({
  invoiceId: z.string().uuid().optional(),
  leadId: z.string().uuid().optional(),
  contactId: z.string().uuid().optional(),
  amount: z.coerce.number().min(0.01),
  method: crmPaymentMethodEnum.optional(),
  status: crmPaymentStatusEnum.optional(),
  reference: z.string().max(100).optional(),
  paidAt: z.string().datetime().optional(),
  notes: z.string().max(10000).optional(),
});

export const updateCrmPaymentSchema = createCrmPaymentSchema.partial();

export const sendCrmInvoiceEmailSchema = z.object({
  email: z.string().email().max(255).optional(),
});

export const publicCrmInvoicePaymentSchema = z.object({
  amount: z.coerce.number().min(0.01),
  email: z.string().email().max(255),
});

export const publicCrmInvoicePaymentVerifySchema = z.object({
  reference: z.string().min(1).max(100),
});

export const crmProductTypeEnum = z.enum(['physical', 'service', 'virtual']);

export const crmStockMovementTypeEnum = z.enum([
  'purchase',
  'sale',
  'adjustment',
  'return_in',
  'return_out',
  'transfer_in',
  'transfer_out',
]);

export const listCrmProductsSchema = paginationSchema.extend({
  type: crmProductTypeEnum.optional(),
  categoryId: z.string().uuid().optional(),
  lowStock: optionalQueryBoolean,
  isActive: optionalQueryBoolean,
  limit: z.coerce.number().int().min(1).max(200).default(20),
});

export const createCrmProductSchema = z.object({
  categoryId: z.string().uuid().optional(),
  sku: z.string().min(1).max(100),
  name: z.string().min(1).max(255),
  description: z.string().max(50000).optional(),
  type: crmProductTypeEnum.optional(),
  unit: z.string().max(50).optional(),
  price: z.coerce.number().min(0).optional(),
  costPrice: z.coerce.number().min(0).optional(),
  trackInventory: z.boolean().optional(),
  quantityOnHand: z.coerce.number().min(0).optional(),
  lowStockThreshold: z.coerce.number().min(0).nullable().optional(),
  reorderPoint: z.coerce.number().min(0).nullable().optional(),
  reorderQuantity: z.coerce.number().min(0).nullable().optional(),
  downloadUrl: z.string().url().max(2048).optional().or(z.literal('')),
  isActive: z.boolean().optional(),
});

export const updateCrmProductSchema = createCrmProductSchema.partial();

export const listCrmProductCategoriesSchema = paginationSchema;

export const createCrmProductCategorySchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(1000).optional(),
  sortOrder: z.coerce.number().int().min(0).optional(),
});

export const updateCrmProductCategorySchema =
  createCrmProductCategorySchema.partial();

export const listCrmStockMovementsSchema = paginationSchema.extend({
  productId: z.string().uuid().optional(),
  type: crmStockMovementTypeEnum.optional(),
});

export const createCrmStockMovementSchema = z
  .object({
    productId: z.string().uuid(),
    type: crmStockMovementTypeEnum,
    quantity: z.coerce.number().positive(),
    locationId: z.string().uuid().optional(),
    fromLocationId: z.string().uuid().optional(),
    toLocationId: z.string().uuid().optional(),
    reference: z.string().max(100).optional(),
    notes: z.string().max(10000).optional(),
  })
  .superRefine((value, ctx) => {
    if (
      value.type === 'transfer_out' &&
      value.fromLocationId &&
      value.toLocationId &&
      value.fromLocationId === value.toLocationId
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Source and destination locations must differ',
        path: ['toLocationId'],
      });
    }
  });

export const listCrmInventoryAlertsSchema = paginationSchema.extend({
  acknowledged: optionalQueryBoolean,
  type: z.enum(['low_stock', 'out_of_stock', 'reorder_point']).optional(),
});

export const listCrmLocationsSchema = paginationSchema.extend({
  isActive: optionalQueryBoolean,
});

export const createCrmLocationSchema = z.object({
  name: z.string().min(1).max(255),
  code: z.string().max(50).optional(),
  addressLine1: z.string().max(255).optional(),
  addressLine2: z.string().max(255).optional(),
  city: z.string().max(100).optional(),
  state: z.string().max(100).optional(),
  country: z.string().max(100).optional(),
  postalCode: z.string().max(20).optional(),
  phone: z.string().max(50).optional(),
  email: z.string().email().max(255).optional().or(z.literal('')),
  isDefault: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export const updateCrmLocationSchema = createCrmLocationSchema.partial();

export type CreateCrmContactInput = z.infer<typeof createCrmContactSchema>;
export type UpdateCrmContactInput = z.infer<typeof updateCrmContactSchema>;
export type BulkImportCrmContactRowInput = z.infer<
  typeof bulkImportCrmContactRowSchema
>;
export type BulkImportCrmContactsInput = z.infer<
  typeof bulkImportCrmContactsSchema
>;
export type CreateCrmLeadInput = z.infer<typeof createCrmLeadSchema>;
export type UpdateCrmLeadInput = z.infer<typeof updateCrmLeadSchema>;
export type MoveCrmLeadStageInput = z.infer<typeof moveCrmLeadStageSchema>;
export type CreateCrmPipelineStageInput = z.infer<
  typeof createCrmPipelineStageSchema
>;
export type UpdateCrmPipelineStageInput = z.infer<
  typeof updateCrmPipelineStageSchema
>;
export type CreateCrmActivityInput = z.infer<typeof createCrmActivitySchema>;
export type UpdateCrmActivityInput = z.infer<typeof updateCrmActivitySchema>;
export type CreateCrmInvoiceInput = z.infer<typeof createCrmInvoiceSchema>;
export type UpdateCrmInvoiceInput = z.infer<typeof updateCrmInvoiceSchema>;
export type CreateCrmPaymentInput = z.infer<typeof createCrmPaymentSchema>;
export type UpdateCrmPaymentInput = z.infer<typeof updateCrmPaymentSchema>;
export type SendCrmInvoiceEmailInput = z.infer<
  typeof sendCrmInvoiceEmailSchema
>;
export type PublicCrmInvoicePaymentInput = z.infer<
  typeof publicCrmInvoicePaymentSchema
>;
export type CreateCrmProductInput = z.infer<typeof createCrmProductSchema>;
export type UpdateCrmProductInput = z.infer<typeof updateCrmProductSchema>;
export type CreateCrmProductCategoryInput = z.infer<
  typeof createCrmProductCategorySchema
>;
export type UpdateCrmProductCategoryInput = z.infer<
  typeof updateCrmProductCategorySchema
>;
export type CreateCrmStockMovementInput = z.infer<
  typeof createCrmStockMovementSchema
>;
export type CreateCrmLocationInput = z.infer<typeof createCrmLocationSchema>;
export type UpdateCrmLocationInput = z.infer<typeof updateCrmLocationSchema>;
export type CreateCrmInvoiceLineItemInput = z.infer<
  typeof createCrmInvoiceLineItemSchema
>;
