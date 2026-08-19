import { z } from 'zod';
import { paginationSchema } from './property.schemas';

export const agentStatusEnum = z.enum(['active', 'inactive', 'suspended']);
export const agentCommissionCalcMethodEnum = z.enum(['flat', 'rate']);
export const agentCommissionTriggerEnum = z.enum([
  'payment_received',
  'sale_closed',
]);
export const agentAssignmentRoleEnum = z.enum([
  'listing_agent',
  'selling_agent',
  'referral',
]);
export const agentAssignmentStatusEnum = z.enum([
  'active',
  'completed',
  'cancelled',
]);
export const agentCommissionStatusEnum = z.enum([
  'accrued',
  'approved',
  'paid',
  'void',
]);
export const agentPayoutStatusEnum = z.enum(['draft', 'paid']);
export const agentVisitOutcomeEnum = z.enum([
  'interested',
  'not_interested',
  'follow_up',
  'offer_made',
  'closed',
  'no_show',
]);

export const listPropertyAgentsSchema = paginationSchema.extend({
  search: z.string().trim().max(200).optional(),
  status: agentStatusEnum.optional(),
});

export const createPropertyAgentSchema = z.object({
  agentCode: z.string().trim().max(50).optional(),
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(255).optional().or(z.literal('')),
  phone: z.string().trim().max(50).optional(),
  jobTitle: z.string().trim().max(100).optional(),
  status: agentStatusEnum.default('active'),
  employeeId: z.string().uuid().nullable().optional(),
  contactId: z.string().uuid().nullable().optional(),
  commissionCalcMethod: agentCommissionCalcMethodEnum.default('rate'),
  commissionValue: z.coerce.number().min(0),
  commissionTrigger: agentCommissionTriggerEnum.default('payment_received'),
  bankName: z.string().trim().max(100).optional(),
  bankAccountName: z.string().trim().max(255).optional(),
  bankAccountNumber: z.string().trim().max(50).optional(),
  notes: z.string().trim().max(5000).optional(),
});

/** UI form for create/edit agent screens (single full name field). */
export const propertyAgentFormSchema = z
  .object({
    fullName: z.string().trim().min(1, 'Name is required').max(200),
    email: z.string().trim().email('Valid email is required').max(255),
    phone: z.string().trim().min(1, 'Phone is required').max(50),
    commissionRate: z.coerce
      .number()
      .min(0, 'Commission rate must be 0 or higher')
      .max(100, 'Commission rate cannot exceed 100%'),
    specialization: z.string().trim().max(100).optional(),
    licenseNumber: z.string().trim().max(50).optional(),
    agentType: z.enum(['staff', 'independent']),
    employeeId: z.string().uuid().optional(),
    status: agentStatusEnum.optional(),
  })
  .refine(
    (value) =>
      value.agentType === 'independent' || Boolean(value.employeeId?.trim()),
    {
      message: 'Select a staff member to link',
      path: ['employeeId'],
    },
  );

export function splitAgentFullName(fullName: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  const firstName = parts[0] ?? '';
  const lastName = parts.slice(1).join(' ') || firstName;
  return { firstName, lastName };
}

export function propertyAgentFormToCreateInput(
  values: z.infer<typeof propertyAgentFormSchema>,
): z.infer<typeof createPropertyAgentSchema> {
  const { firstName, lastName } = splitAgentFullName(values.fullName);
  return {
    firstName,
    lastName,
    email: values.email,
    phone: values.phone,
    agentCode: values.licenseNumber?.trim() || undefined,
    jobTitle: values.specialization?.trim() || undefined,
    status: values.status ?? 'active',
    employeeId:
      values.agentType === 'staff' ? (values.employeeId ?? null) : null,
    commissionCalcMethod: 'rate',
    commissionValue: values.commissionRate,
    commissionTrigger: 'payment_received',
  };
}

export const updatePropertyAgentSchema = createPropertyAgentSchema.partial();

export const listPropertyAgentAssignmentsSchema = paginationSchema.extend({
  agentId: z.string().uuid().optional(),
  propertyId: z.string().uuid().optional(),
  listingId: z.string().uuid().optional(),
  status: agentAssignmentStatusEnum.optional(),
});

export const createPropertyAgentAssignmentSchema = z
  .object({
    agentId: z.string().uuid(),
    propertyId: z.string().uuid().nullable().optional(),
    listingId: z.string().uuid().nullable().optional(),
    leadId: z.string().uuid().nullable().optional(),
    role: agentAssignmentRoleEnum.default('selling_agent'),
    commissionCalcMethod: agentCommissionCalcMethodEnum.optional(),
    commissionValue: z.coerce.number().min(0).optional(),
    commissionTrigger: agentCommissionTriggerEnum.optional(),
    notes: z.string().trim().max(5000).optional(),
  })
  .refine(
    (value) => Boolean(value.propertyId || value.listingId || value.leadId),
    { message: 'Assign to a property, listing, or lead', path: ['propertyId'] },
  );

export const updatePropertyAgentAssignmentSchema = z.object({
  role: agentAssignmentRoleEnum.optional(),
  status: agentAssignmentStatusEnum.optional(),
  commissionCalcMethod: agentCommissionCalcMethodEnum.nullable().optional(),
  commissionValue: z.coerce.number().min(0).nullable().optional(),
  commissionTrigger: agentCommissionTriggerEnum.nullable().optional(),
  notes: z.string().trim().max(5000).nullable().optional(),
});

export const listPropertyAgentCommissionsSchema = paginationSchema.extend({
  agentId: z.string().uuid().optional(),
  status: agentCommissionStatusEnum.optional(),
  listingId: z.string().uuid().optional(),
});

export const createManualAgentCommissionSchema = z.object({
  agentId: z.string().uuid(),
  assignmentId: z.string().uuid().optional(),
  propertyId: z.string().uuid().optional(),
  listingId: z.string().uuid().optional(),
  baseAmount: z.coerce.number().positive(),
  calcMethod: agentCommissionCalcMethodEnum,
  calcValue: z.coerce.number().min(0),
  description: z.string().trim().max(500).optional(),
  notes: z.string().trim().max(5000).optional(),
});

export const accrueAgentCommissionFromPaymentSchema = z.object({
  paymentId: z.string().uuid(),
});

export const accrueAgentCommissionFromSaleSchema = z.object({
  listingId: z.string().uuid(),
  saleAmount: z.coerce.number().positive().optional(),
});

export const listPropertyAgentPayoutsSchema = paginationSchema.extend({
  agentId: z.string().uuid().optional(),
  status: agentPayoutStatusEnum.optional(),
});

export const createPropertyAgentPayoutSchema = z.object({
  agentId: z.string().uuid(),
  commissionIds: z.array(z.string().uuid()).min(1),
  notes: z.string().trim().max(5000).optional(),
});

export const listPropertyAgentVisitsSchema = paginationSchema.extend({
  agentId: z.string().uuid().optional(),
  listingId: z.string().uuid().optional(),
});

export const createPropertyAgentVisitSchema = z.object({
  agentId: z.string().uuid(),
  assignmentId: z.string().uuid().optional(),
  propertyId: z.string().uuid().optional(),
  listingId: z.string().uuid().optional(),
  outcome: agentVisitOutcomeEnum,
  visitedAt: z.string().datetime({ offset: true }),
  notes: z.string().trim().max(5000).optional(),
});

export const listPropertyAgentTerritoriesSchema = paginationSchema.extend({
  agentId: z.string().uuid().optional(),
});

export const createPropertyAgentTerritorySchema = z.object({
  agentId: z.string().uuid(),
  name: z.string().trim().min(1).max(150),
  description: z.string().trim().max(5000).optional(),
  estateId: z.string().uuid().nullable().optional(),
  isActive: z.boolean().default(true),
});

export const updatePropertyAgentTerritorySchema =
  createPropertyAgentTerritorySchema
    .omit({ agentId: true })
    .partial();

export type CreatePropertyAgentInput = z.infer<typeof createPropertyAgentSchema>;
export type PropertyAgentFormInput = z.infer<typeof propertyAgentFormSchema>;
export type UpdatePropertyAgentInput = z.infer<typeof updatePropertyAgentSchema>;
export type CreatePropertyAgentAssignmentInput = z.infer<
  typeof createPropertyAgentAssignmentSchema
>;
export type UpdatePropertyAgentAssignmentInput = z.infer<
  typeof updatePropertyAgentAssignmentSchema
>;
export type CreateManualAgentCommissionInput = z.infer<
  typeof createManualAgentCommissionSchema
>;
export type CreatePropertyAgentPayoutInput = z.infer<
  typeof createPropertyAgentPayoutSchema
>;
export type CreatePropertyAgentVisitInput = z.infer<
  typeof createPropertyAgentVisitSchema
>;
export type CreatePropertyAgentTerritoryInput = z.infer<
  typeof createPropertyAgentTerritorySchema
>;
export type UpdatePropertyAgentTerritoryInput = z.infer<
  typeof updatePropertyAgentTerritorySchema
>;
