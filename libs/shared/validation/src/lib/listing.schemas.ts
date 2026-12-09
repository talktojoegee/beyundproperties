import { z } from 'zod';
import { paginationSchema } from './property.schemas';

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

export const propertyListingStatusEnum = z.enum([
  'draft',
  'published',
  'unpublished',
  'expired',
  'archived',
  'sold',
  'rented',
]);

export const propertyListingTypeEnum = z.enum(['sale', 'rent', 'lease']);

export const listPropertyListingsSchema = paginationSchema.extend({
  status: propertyListingStatusEnum.optional(),
  listingType: propertyListingTypeEnum.optional(),
  propertyId: z.string().uuid().optional(),
  estateId: z.string().uuid().optional(),
  featured: optionalQueryBoolean,
});

export const listPublicPropertyListingsSchema = paginationSchema.extend({
  listingType: propertyListingTypeEnum.optional(),
  featured: optionalQueryBoolean,
});

export const createPropertyListingSchema = z.object({
  propertyId: z.string().uuid(),
  title: z.string().min(1).max(255),
  headline: z.string().max(500).optional(),
  description: z.string().max(20000).optional(),
  listingType: propertyListingTypeEnum,
  price: z.coerce.number().min(0).optional(),
  rentalPrice: z.coerce.number().min(0).optional(),
  currency: z.string().length(3).default('NGN'),
  isFeatured: z.boolean().optional(),
  featuredUntil: z.string().optional().nullable(),
  expiresAt: z.string().optional().nullable(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export const updatePropertyListingSchema = createPropertyListingSchema
  .partial()
  .omit({ propertyId: true });

export const submitPropertyListingInquirySchema = z.object({
  name: z.string().min(1).max(200),
  email: z.string().email().max(255).optional(),
  phone: z.string().max(50).optional(),
  message: z.string().max(5000).optional(),
});

export const submitPublicPropertyListingInquirySchema =
  submitPropertyListingInquirySchema.extend({
    website: z.string().max(200).optional(),
    startedAt: z.coerce.number().int().positive(),
    turnstileToken: z.string().trim().optional(),
  });

export const renewPropertyListingSchema = z.object({
  expiresAt: z.string().min(1),
});

export type CreatePropertyListingInput = z.infer<
  typeof createPropertyListingSchema
>;
export type UpdatePropertyListingInput = z.infer<
  typeof updatePropertyListingSchema
>;
export type ListPropertyListingsInput = z.infer<
  typeof listPropertyListingsSchema
>;
export type ListPublicPropertyListingsInput = z.infer<
  typeof listPublicPropertyListingsSchema
>;
export type SubmitPropertyListingInquiryInput = z.infer<
  typeof submitPropertyListingInquirySchema
>;
export type SubmitPublicPropertyListingInquiryInput = z.infer<
  typeof submitPublicPropertyListingInquirySchema
>;
