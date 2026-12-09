import { z } from 'zod';

const crmContactTypeEnum = z.enum(['lead', 'client', 'vendor', 'other']);

const optionalQueryBoolean = z.preprocess((val) => {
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

export const propertyTypeEnum = z.enum([
  'residential',
  'commercial',
  'mixed',
  'apartment',
  'house',
  'land',
  'warehouse',
  'condo',
]);

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().max(255).optional(),
});

export const createPropertySchema = z.object({
  propertyCode: z.string().max(50).optional(),
  name: z.string().min(1).max(255),
  description: z.string().max(20000).optional(),
  type: propertyTypeEnum.optional(),
  addressLine1: z.string().max(255).optional(),
  addressLine2: z.string().max(255).optional(),
  city: z.string().max(100).optional(),
  state: z.string().max(100).optional(),
  postalCode: z.string().max(20).optional(),
  country: z.string().length(2).default('NG'),
  latitude: z.coerce.number().optional(),
  longitude: z.coerce.number().optional(),
  listingPrice: z.coerce.number().min(0).optional(),
  rentalPrice: z.coerce.number().min(0).optional(),
  bedrooms: z.coerce.number().int().min(0).optional(),
  bathrooms: z.coerce.number().min(0).optional(),
  areaSqft: z.coerce.number().min(0).optional(),
  yearBuilt: z.coerce.number().int().min(1800).max(2100).optional(),
  amenities: z.array(z.string()).optional(),
  status: z.string().max(50).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
  estateId: z.string().uuid().optional().nullable(),
  kind: z.string().max(50).optional().nullable(),
  category: z.string().max(50).optional().nullable(),
});

export const updatePropertySchema = createPropertySchema.partial();

export const bulkImportPropertyRowSchema = createPropertySchema;
export const bulkImportPropertiesSchema = z.object({
  rows: z.array(bulkImportPropertyRowSchema).min(1).max(500),
});

export const createBuildingSchema = z.object({
  name: z.string().min(1).max(100),
  floors: z.coerce.number().int().positive().optional(),
  yearBuilt: z.coerce.number().int().min(1800).max(2100).optional(),
});

export const updateBuildingSchema = createBuildingSchema.partial();

export const createUnitSchema = z.object({
  unitNumber: z.string().min(1).max(50),
  floor: z.coerce.number().int().optional(),
  bedrooms: z.coerce.number().int().min(0).optional(),
  bathrooms: z.coerce.number().min(0).optional(),
  sqft: z.coerce.number().int().positive().optional(),
  rentAmount: z.coerce.number().min(0).optional(),
  status: z.enum(['vacant', 'occupied', 'maintenance']).optional(),
});

export const updateUnitSchema = createUnitSchema.partial();

export const listBuildingsSchema = paginationSchema.extend({
  propertyId: z.string().uuid().optional(),
});

export const listUnitsSchema = paginationSchema.extend({
  status: z.enum(['vacant', 'occupied', 'maintenance']).optional(),
  propertyId: z.string().uuid().optional(),
  buildingId: z.string().uuid().optional(),
});

export const createOwnerSchema = z.object({
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  email: z.string().email().max(255).optional().or(z.literal('')),
  phone: z.string().max(50).optional(),
  company: z.string().max(255).optional(),
  type: crmContactTypeEnum.optional(),
  notes: z.string().max(10000).optional(),
  address: z.record(z.string(), z.unknown()).optional(),
});

export const updateOwnerSchema = createOwnerSchema.partial();

export const listOwnersSchema = paginationSchema.extend({
  withPropertiesOnly: optionalQueryBoolean,
});

export const linkPropertyOwnerSchema = z.object({
  ownerId: z.string().uuid(),
  ownershipPct: z.coerce.number().min(0).max(100).default(100),
});

export const allocatePropertyOwnerSchema = z.object({
  propertyId: z.string().uuid(),
  ownerId: z.string().uuid(),
  ownershipPct: z.coerce.number().min(0).max(100).default(100),
  notes: z.string().max(2000).optional(),
});

export const allocatePropertyContactsSchema = z
  .object({
    propertyId: z.string().uuid(),
    allocations: z
      .array(
        z.object({
          contactId: z.string().uuid(),
          ownershipPct: z.coerce.number().min(0).max(100),
        }),
      )
      .min(1),
    notes: z.string().max(2000).optional(),
  })
  .superRefine((data, ctx) => {
    const total = data.allocations.reduce(
      (sum, item) => sum + item.ownershipPct,
      0,
    );
    if (total > 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Total ownership percentage cannot exceed 100%',
        path: ['allocations'],
      });
    }
  });

export const updatePropertyAllocationSchema = z.object({
  ownershipPct: z.coerce.number().min(0).max(100),
  notes: z.string().max(2000).optional(),
});

export const transferPropertyOwnershipSchema = z.object({
  propertyId: z.string().uuid(),
  fromOwnerId: z.string().uuid(),
  toOwnerId: z.string().uuid(),
  ownershipPct: z.coerce.number().min(0.01).max(100),
  notes: z.string().max(2000).optional(),
});

export const propertyOwnershipRequestStatusEnum = z.enum([
  'pending',
  'approved',
  'rejected',
  'cancelled',
]);

export const propertyOwnershipRequestTypeEnum = z.enum([
  'allocation',
  'deallocation',
  'update',
  'transfer',
]);

export const listPropertyOwnershipRequestsSchema = paginationSchema.extend({
  status: propertyOwnershipRequestStatusEnum.optional(),
  requestType: propertyOwnershipRequestTypeEnum.optional(),
  propertyId: z.string().uuid().optional(),
  pendingApprovals: optionalQueryBoolean,
});

export const reviewPropertyOwnershipRequestSchema = z.object({
  status: z.enum(['approved', 'rejected']),
  rejectionReason: z.string().max(2000).optional(),
});

export const createPropertyOwnershipDeallocationRequestSchema = z.object({
  propertyId: z.string().uuid(),
  ownerId: z.string().uuid(),
  notes: z.string().max(2000).optional(),
});

export const createPropertyOwnershipTransferRequestSchema = z
  .object({
    propertyId: z.string().uuid(),
    fromOwnerId: z.string().uuid(),
    toContactId: z.string().uuid().optional(),
    toOwnerId: z.string().uuid().optional(),
    ownershipPct: z.coerce.number().min(0.01).max(100),
    notes: z.string().max(2000).optional(),
  })
  .refine((value) => Boolean(value.toContactId || value.toOwnerId), {
    message: 'Select a recipient contact or owner',
    path: ['toContactId'],
  })
  .refine((value) => !(value.toContactId && value.toOwnerId), {
    message: 'Specify either a recipient contact or owner, not both',
    path: ['toContactId'],
  });

export const listPropertyOwnershipAuditLogsSchema = paginationSchema.extend({
  propertyId: z.string().uuid().optional(),
  ownerId: z.string().uuid().optional(),
  requestId: z.string().uuid().optional(),
  contactId: z.string().uuid().optional(),
});

export const listPropertyOwnershipHistorySchema = paginationSchema.extend({
  propertyId: z.string().uuid().optional(),
  search: z.string().max(200).optional(),
});

export const listPropertyOwnershipDocumentsSchema = z
  .object({
    propertyId: z.string().uuid().optional(),
    ownerId: z.string().uuid().optional(),
    requestId: z.string().uuid().optional(),
    eventId: z.string().uuid().optional(),
    contactId: z.string().uuid().optional(),
  })
  .refine(
    (value) =>
      Boolean(
        value.propertyId ||
          value.ownerId ||
          value.requestId ||
          value.eventId ||
          value.contactId,
      ),
    { message: 'At least one document filter is required' },
  );

export const createLeaseFeeLineItemSchema = z.object({
  feeTypeOptionId: z.string().uuid().optional(),
  feeTypeSlug: z.string().min(1).max(50).optional(),
  label: z.string().min(1).max(100).optional(),
  amount: z.coerce.number().positive('Fee amount must be greater than zero'),
});

export const createLeaseSchema = z
  .object({
    unitId: z.string().uuid(),
    residentId: z.string().uuid(),
    startDate: z.coerce.date(),
    endDate: z.coerce.date().optional(),
    rentAmount: z.coerce.number().min(0),
    /** @deprecated Prefer amountPaidNow — kept for backward compatibility. */
    depositAmount: z.coerce.number().min(0).optional(),
    /** Cash collected from the tenant at signing / move-in. */
    amountPaidNow: z.coerce.number().min(0).optional(),
    feeLineItems: z.array(createLeaseFeeLineItemSchema).max(30).optional(),
    terms: z.record(z.string(), z.unknown()).optional(),
  })
  .superRefine((data, ctx) => {
    const amountPaidNow = data.amountPaidNow ?? data.depositAmount;
    const feesTotal = (data.feeLineItems ?? []).reduce(
      (sum, item) => sum + item.amount,
      0,
    );
    const maxPayable = data.rentAmount + feesTotal;

    for (const [index, item] of (data.feeLineItems ?? []).entries()) {
      if (!item.feeTypeOptionId && !item.feeTypeSlug && !item.label) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Select a fee type or provide a label',
          path: ['feeLineItems', index, 'feeTypeOptionId'],
        });
      }
    }

    if (amountPaidNow != null && amountPaidNow > maxPayable + 0.0001) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Amount paid now cannot exceed annual rent plus selected fees',
        path: ['amountPaidNow'],
      });
    }
  });

export const updateLeaseSchema = z
  .object({
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().nullable().optional(),
    rentAmount: z.coerce.number().min(0).optional(),
    depositAmount: z.coerce.number().min(0).nullable().optional(),
    amountPaidNow: z.coerce.number().min(0).nullable().optional(),
    feeLineItems: z.array(createLeaseFeeLineItemSchema).max(30).optional(),
    terms: z.record(z.string(), z.unknown()).optional(),
  })
  .superRefine((data, ctx) => {
    const amountPaidNow = data.amountPaidNow ?? data.depositAmount;
    if (
      amountPaidNow != null &&
      data.rentAmount != null &&
      data.feeLineItems == null &&
      amountPaidNow > data.rentAmount
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          'Amount paid now cannot exceed annual rent when no fee lines are provided',
        path: ['amountPaidNow'],
      });
    }
  });

export type CreateLeaseFeeLineItemInput = z.infer<
  typeof createLeaseFeeLineItemSchema
>;

export const listPropertiesSchema = paginationSchema.extend({
  status: z.string().max(50).optional(),
  type: propertyTypeEnum.optional(),
  kind: z.string().max(50).optional(),
  category: z.string().max(50).optional(),
  city: z.string().max(100).optional(),
  estateId: z.string().uuid().optional(),
});

export const listPropertyEstatesSchema = paginationSchema.extend({
  search: z.string().optional(),
  isActive: optionalQueryBoolean,
});

export const createPropertyEstateSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().max(5000).optional(),
  city: z.string().max(100).optional(),
  state: z.string().max(100).optional(),
  country: z.string().length(2).default('NG'),
  isActive: z.boolean().optional(),
});

export const updatePropertyEstateSchema = createPropertyEstateSchema.partial();

export const assignPropertyEstatePropertiesSchema = z.object({
  propertyIds: z.array(z.string().uuid()).min(1).max(100),
});

export const propertyStatusColorEnum = z.enum([
  'gray',
  'green',
  'red',
  'amber',
  'blue',
  'brand',
  'violet',
]);

export const createPropertyStatusOptionSchema = z.object({
  label: z.string().min(1).max(100),
  color: propertyStatusColorEnum.default('gray'),
  sortOrder: z.coerce.number().int().min(0).optional(),
  isDefault: z.boolean().optional(),
});

export const updatePropertyStatusOptionSchema =
  createPropertyStatusOptionSchema.partial();

export const listPropertyStatusOptionsSchema = paginationSchema;

export const createPropertyKindOptionSchema = z.object({
  label: z.string().min(1).max(100),
  description: z.string().max(5000).optional(),
  sortOrder: z.coerce.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
});

export const updatePropertyKindOptionSchema =
  createPropertyKindOptionSchema.partial();

export const listPropertyKindOptionsSchema = paginationSchema;

export const createPropertyCategoryOptionSchema = z.object({
  label: z.string().min(1).max(100),
  description: z.string().max(5000).optional(),
  sortOrder: z.coerce.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
});

export const updatePropertyCategoryOptionSchema =
  createPropertyCategoryOptionSchema.partial();

export const listPropertyCategoryOptionsSchema = paginationSchema;

export const listLeasesSchema = paginationSchema.extend({
  status: z
    .enum(['draft', 'active', 'expired', 'terminated', 'cancelled'])
    .optional(),
  statuses: z.string().max(120).optional(),
  unitId: z.string().uuid().optional(),
  residentId: z.string().uuid().optional(),
  renewalWithinDays: z.coerce.number().int().min(1).max(365).optional(),
});

export type CreatePropertyInput = z.infer<typeof createPropertySchema>;
export type UpdatePropertyInput = z.infer<typeof updatePropertySchema>;
export type BulkImportPropertyRowInput = z.infer<
  typeof bulkImportPropertyRowSchema
>;
export type BulkImportPropertiesInput = z.infer<
  typeof bulkImportPropertiesSchema
>;
export type CreateBuildingInput = z.infer<typeof createBuildingSchema>;
export type CreateUnitInput = z.infer<typeof createUnitSchema>;
export type UpdateUnitInput = z.infer<typeof updateUnitSchema>;
export type ListBuildingsQuery = z.infer<typeof listBuildingsSchema>;
export type ListUnitsQuery = z.infer<typeof listUnitsSchema>;
export type CreateOwnerInput = z.infer<typeof createOwnerSchema>;
export type CreateLeaseInput = z.infer<typeof createLeaseSchema>;
export type UpdateLeaseInput = z.infer<typeof updateLeaseSchema>;
export type LinkPropertyOwnerInput = z.infer<typeof linkPropertyOwnerSchema>;
export type AllocatePropertyOwnerInput = z.infer<
  typeof allocatePropertyOwnerSchema
>;
export type AllocatePropertyContactsInput = z.infer<
  typeof allocatePropertyContactsSchema
>;
export type UpdatePropertyAllocationInput = z.infer<
  typeof updatePropertyAllocationSchema
>;
export type TransferPropertyOwnershipInput = z.infer<
  typeof transferPropertyOwnershipSchema
>;
export type UpdateOwnerInput = z.infer<typeof updateOwnerSchema>;
export type CreatePropertyStatusOptionInput = z.infer<
  typeof createPropertyStatusOptionSchema
>;
export type UpdatePropertyStatusOptionInput = z.infer<
  typeof updatePropertyStatusOptionSchema
>;
export type CreatePropertyEstateInput = z.infer<
  typeof createPropertyEstateSchema
>;
export type UpdatePropertyEstateInput = z.infer<
  typeof updatePropertyEstateSchema
>;
export type AssignPropertyEstatePropertiesInput = z.infer<
  typeof assignPropertyEstatePropertiesSchema
>;
export type CreatePropertyKindOptionInput = z.infer<
  typeof createPropertyKindOptionSchema
>;
export type UpdatePropertyKindOptionInput = z.infer<
  typeof updatePropertyKindOptionSchema
>;
export type CreatePropertyCategoryOptionInput = z.infer<
  typeof createPropertyCategoryOptionSchema
>;
export type UpdatePropertyCategoryOptionInput = z.infer<
  typeof updatePropertyCategoryOptionSchema
>;
export type ListPropertyOwnershipRequestsInput = z.infer<
  typeof listPropertyOwnershipRequestsSchema
>;
export type ReviewPropertyOwnershipRequestInput = z.infer<
  typeof reviewPropertyOwnershipRequestSchema
>;
export type CreatePropertyOwnershipDeallocationRequestInput = z.infer<
  typeof createPropertyOwnershipDeallocationRequestSchema
>;
export type CreatePropertyOwnershipTransferRequestInput = z.infer<
  typeof createPropertyOwnershipTransferRequestSchema
>;
export type ListPropertyOwnershipAuditLogsInput = z.infer<
  typeof listPropertyOwnershipAuditLogsSchema
>;
export type ListPropertyOwnershipDocumentsInput = z.infer<
  typeof listPropertyOwnershipDocumentsSchema
>;
