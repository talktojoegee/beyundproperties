import { z } from 'zod';
import { paginationSchema } from './property.schemas';

export const registryStatusEnum = z.enum(['Active', 'Inactive']);
export const featureDomainEnum = z.enum(['Image', 'Video', 'Voice', 'Audio']);
export const providerStatusEnum = z.enum(['Active', 'Inactive']);

export const listModelFeaturesSchema = paginationSchema.extend({
  domain: featureDomainEnum.optional(),
  status: registryStatusEnum.optional(),
});

export const createModelFeatureSchema = z.object({
  domain: featureDomainEnum,
  featureName: z.string().min(1).max(120),
  status: registryStatusEnum.default('Active'),
});

export const updateModelFeatureSchema = createModelFeatureSchema.partial();

export const listModelFamiliesSchema = paginationSchema.extend({
  domain: featureDomainEnum.optional(),
  status: registryStatusEnum.optional(),
});

export const createModelFamilySchema = z.object({
  name: z.string().min(1).max(120),
  domain: featureDomainEnum,
  status: registryStatusEnum.default('Active'),
});

export const updateModelFamilySchema = createModelFamilySchema.partial();

export const listModelResolutionsSchema = paginationSchema.extend({
  status: registryStatusEnum.optional(),
});

export const createModelResolutionSchema = z.object({
  name: z.string().min(1).max(120),
  resolution: z
    .string()
    .min(1)
    .max(32)
    .regex(/^\d+x\d+$/i, 'Resolution must be in WxH format'),
  status: registryStatusEnum.default('Active'),
});

export const updateModelResolutionSchema = createModelResolutionSchema.partial();

export const listModelAspectRatiosSchema = paginationSchema.extend({
  status: registryStatusEnum.optional(),
});

export const createModelAspectRatioSchema = z.object({
  name: z.string().min(1).max(120),
  ratio: z.string().min(1).max(16),
  usage: z.string().max(255).optional(),
  status: registryStatusEnum.default('Active'),
});

export const updateModelAspectRatioSchema = createModelAspectRatioSchema.partial();

export const listModelProvidersSchema = paginationSchema.extend({
  status: providerStatusEnum.optional(),
});

export const createModelProviderSchema = z.object({
  providerName: z.string().min(1).max(255),
  baseUrl: z.string().url().max(500),
  apiKey: z.string().min(1),
  status: providerStatusEnum.default('Active'),
});

export const updateModelProviderSchema = z.object({
  providerName: z.string().min(1).max(255).optional(),
  baseUrl: z.string().url().max(500).optional(),
  apiKey: z.string().min(1).optional(),
  status: providerStatusEnum.optional(),
});

export const listModelRegistryEntriesSchema = paginationSchema.extend({
  domain: featureDomainEnum.optional(),
  featureName: z.string().max(120).optional(),
  familyId: z.string().uuid().optional(),
  status: registryStatusEnum.optional(),
});

export const createModelRegistryEntrySchema = z.object({
  displayName: z.string().min(1).max(255),
  providerModelId: z.string().min(1).max(255),
  domain: featureDomainEnum,
  featureName: z.string().min(1).max(120),
  providerId: z.string().uuid().optional().nullable(),
  familyId: z.string().uuid().optional().nullable(),
  fallbackModelId: z.string().uuid().optional().nullable(),
  resolutionIds: z.array(z.string().uuid()).default([]),
  maxResolution: z.string().max(32).optional().nullable(),
  maxDurationSec: z.coerce.number().int().min(0).default(0),
  creditsPerGen: z.coerce.number().min(0).default(0),
  providerCostUsd: z.coerce.number().min(0).default(0),
  avgGenTimeSec: z.coerce.number().int().min(0).default(60),
  reference: z.string().max(500).optional().nullable(),
  status: registryStatusEnum.default('Active'),
});

export const updateModelRegistryEntrySchema =
  createModelRegistryEntrySchema.partial();
