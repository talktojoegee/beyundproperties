import { z } from 'zod';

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
});

export const updatePropertySchema = createPropertySchema.partial();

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

export const createOwnerSchema = z.object({
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  email: z.string().email().optional(),
  phone: z.string().max(50).optional(),
  address: z.record(z.string(), z.unknown()).optional(),
});

export const updateOwnerSchema = createOwnerSchema.partial();

export const linkPropertyOwnerSchema = z.object({
  ownerId: z.string().uuid(),
  ownershipPct: z.coerce.number().min(0).max(100).default(100),
});

export const createResidentSchema = z.object({
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  email: z.string().email().optional(),
  phone: z.string().max(50).optional(),
});

export const updateResidentSchema = createResidentSchema.partial();

export const createLeaseSchema = z.object({
  unitId: z.string().uuid(),
  residentId: z.string().uuid(),
  startDate: z.coerce.date(),
  endDate: z.coerce.date().optional(),
  rentAmount: z.coerce.number().min(0),
  depositAmount: z.coerce.number().min(0).optional(),
  terms: z.record(z.string(), z.unknown()).optional(),
});

export const updateLeaseSchema = z.object({
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().nullable().optional(),
  rentAmount: z.coerce.number().min(0).optional(),
  depositAmount: z.coerce.number().min(0).nullable().optional(),
  terms: z.record(z.string(), z.unknown()).optional(),
});

export const listPropertiesSchema = paginationSchema.extend({
  status: z.string().max(50).optional(),
  type: propertyTypeEnum.optional(),
  city: z.string().max(100).optional(),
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

export const listLeasesSchema = paginationSchema.extend({
  status: z.enum(['draft', 'active', 'expired', 'terminated']).optional(),
  unitId: z.string().uuid().optional(),
  residentId: z.string().uuid().optional(),
});

export type CreatePropertyInput = z.infer<typeof createPropertySchema>;
export type UpdatePropertyInput = z.infer<typeof updatePropertySchema>;
export type CreateBuildingInput = z.infer<typeof createBuildingSchema>;
export type CreateUnitInput = z.infer<typeof createUnitSchema>;
export type CreateOwnerInput = z.infer<typeof createOwnerSchema>;
export type CreateResidentInput = z.infer<typeof createResidentSchema>;
export type UpdateResidentInput = z.infer<typeof updateResidentSchema>;
export type CreateLeaseInput = z.infer<typeof createLeaseSchema>;
export type UpdateLeaseInput = z.infer<typeof updateLeaseSchema>;
export type LinkPropertyOwnerInput = z.infer<typeof linkPropertyOwnerSchema>;
export type CreatePropertyStatusOptionInput = z.infer<
  typeof createPropertyStatusOptionSchema
>;
export type UpdatePropertyStatusOptionInput = z.infer<
  typeof updatePropertyStatusOptionSchema
>;
