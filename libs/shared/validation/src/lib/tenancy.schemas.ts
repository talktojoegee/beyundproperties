import { z } from 'zod';

export const leasePaymentTypeEnum = z.enum([
  'rent',
  'deposit',
  'balance',
  'fee',
]);
export const leasePaymentMethodEnum = z.enum([
  'cash',
  'bank_transfer',
  'card',
  'cheque',
  'other',
]);

export const createLeasePaymentSchema = z.object({
  type: leasePaymentTypeEnum,
  amount: z.coerce.number().positive('Amount must be greater than zero'),
  method: leasePaymentMethodEnum.default('bank_transfer'),
  reference: z.string().max(100).optional().or(z.literal('')),
  notes: z.string().max(2000).optional().or(z.literal('')),
  paidAt: z.coerce.date().optional(),
  postToLedger: z.boolean().optional(),
});

export const sendTenantReminderSchema = z.object({
  type: z.enum(['renewal', 'rent_due', 'welcome']),
  leaseId: z.string().uuid().optional(),
  channel: z.enum(['email', 'sms', 'both']).default('email'),
  /** Approved Bulk SMS sender ID label (e.g. "AcmeProp"). Optional — falls back to first APPROVED sender. */
  senderId: z.string().min(2).max(11).optional(),
});

export const updateTenancySettingsSchema = z.object({
  renewalReminderDays: z.coerce.number().int().min(1).max(365).optional(),
  rentDueReminderDays: z.coerce.number().int().min(1).max(365).optional(),
  noticePeriodDays: z.coerce.number().int().min(1).max(365).optional(),
  defaultLeaseTermMonths: z.coerce.number().int().min(1).max(60).optional(),
  postPaymentsToLedger: z.boolean().optional(),
  emailRenewalSubject: z.string().max(255).optional().nullable(),
  emailRenewalBody: z.string().max(20000).optional().nullable(),
  emailRentDueSubject: z.string().max(255).optional().nullable(),
  emailRentDueBody: z.string().max(20000).optional().nullable(),
  emailWelcomeSubject: z.string().max(255).optional().nullable(),
  emailWelcomeBody: z.string().max(20000).optional().nullable(),
  smsRenewalTemplate: z.string().max(1000).optional().nullable(),
  smsRentDueTemplate: z.string().max(1000).optional().nullable(),
  smsWelcomeTemplate: z.string().max(1000).optional().nullable(),
});

export const tenantPortalLoginSchema = z.object({
  tenantId: z
    .string()
    .trim()
    .min(4, 'Tenant ID is required')
    .max(16)
    .transform((value) => value.toUpperCase()),
  password: z.string().min(1, 'Password is required').max(128),
});

export const tenantPortalChangePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128)
    .regex(/[A-Z]/, 'Password must contain an uppercase letter')
    .regex(/[a-z]/, 'Password must contain a lowercase letter')
    .regex(/[0-9]/, 'Password must contain a number'),
});

const portalOptionalText = z
  .string()
  .trim()
  .max(500)
  .optional()
  .or(z.literal(''));

const portalContactSchema = z
  .object({
    fullName: z.string().trim().max(200).optional().or(z.literal('')),
    relationship: z.string().trim().max(100).optional().or(z.literal('')),
    phone: z.string().trim().max(50).optional().or(z.literal('')),
    address: portalOptionalText,
  })
  .optional();

const portalGuarantorSchema = z
  .object({
    fullName: z.string().trim().max(200).optional().or(z.literal('')),
    phone: z.string().trim().max(50).optional().or(z.literal('')),
    address: portalOptionalText,
    occupation: z.string().trim().max(150).optional().or(z.literal('')),
  })
  .optional();

export const tenantPortalUpdateProfileSchema = z.object({
  phone: z.string().trim().max(50).optional().or(z.literal('')),
  alternatePhone: z.string().trim().max(50).optional().or(z.literal('')),
  profile: z
    .object({
      dateOfBirth: z.string().trim().max(10).optional().or(z.literal('')),
      gender: z.enum(['male', 'female', 'other', '']).optional(),
      maritalStatus: z
        .enum(['single', 'married', 'divorced', 'widowed', 'other', ''])
        .optional(),
      nationality: z.string().trim().max(100).optional().or(z.literal('')),
      stateOfOrigin: z.string().trim().max(100).optional().or(z.literal('')),
      lga: z.string().trim().max(100).optional().or(z.literal('')),
      currentAddress: portalOptionalText,
      currentCity: z.string().trim().max(100).optional().or(z.literal('')),
      currentState: z.string().trim().max(100).optional().or(z.literal('')),
      idType: z
        .enum([
          'nin',
          'passport',
          'drivers_license',
          'voters_card',
          'other',
          '',
        ])
        .optional(),
      idNumber: z.string().trim().max(50).optional().or(z.literal('')),
      occupation: z.string().trim().max(150).optional().or(z.literal('')),
      employerName: z.string().trim().max(255).optional().or(z.literal('')),
      employerAddress: portalOptionalText,
      numberOfOccupants: z.preprocess(
        (value) => (value === '' || value == null ? undefined : value),
        z.coerce.number().int().min(1).max(50).optional(),
      ),
      nextOfKin: portalContactSchema,
      emergencyContact: portalContactSchema,
      previousLandlord: portalContactSchema,
      guarantor: portalGuarantorSchema,
    })
    .optional(),
});

export const tenantPortalRenewalRequestSchema = z.object({
  leaseId: z.string().uuid(),
  requestedTermMonths: z.coerce.number().int().min(1).max(60).default(12),
  message: z.string().trim().max(2000).optional().or(z.literal('')),
});

export const enableResidentPortalSchema = z
  .object({
    password: z
      .string()
      .min(8)
      .max(128)
      .regex(/[A-Z]/)
      .regex(/[a-z]/)
      .regex(/[0-9]/)
      .optional(),
  })
  .default({});

export const reviewLeaseRenewalRequestSchema = z
  .object({
    note: z.string().trim().max(2000).optional().or(z.literal('')),
  })
  .default({});

export type CreateLeasePaymentInput = z.infer<typeof createLeasePaymentSchema>;
export type SendTenantReminderInput = z.infer<typeof sendTenantReminderSchema>;
export type UpdateTenancySettingsInput = z.infer<
  typeof updateTenancySettingsSchema
>;
export type TenantPortalLoginInput = z.infer<typeof tenantPortalLoginSchema>;
export type TenantPortalChangePasswordInput = z.infer<
  typeof tenantPortalChangePasswordSchema
>;
export type TenantPortalUpdateProfileInput = z.infer<
  typeof tenantPortalUpdateProfileSchema
>;
export type TenantPortalRenewalRequestInput = z.infer<
  typeof tenantPortalRenewalRequestSchema
>;
export type EnableResidentPortalInput = z.infer<
  typeof enableResidentPortalSchema
>;
export type ReviewLeaseRenewalRequestInput = z.infer<
  typeof reviewLeaseRenewalRequestSchema
>;

export const tenantPortalMaintenanceRequestSchema = z.object({
  title: z.string().trim().min(3).max(160),
  category: z.enum([
    'plumbing',
    'electrical',
    'appliance',
    'hvac',
    'security',
    'general',
  ]),
  description: z.string().trim().min(8).max(2000),
  priority: z.enum(['low', 'normal', 'urgent']).default('normal'),
});

export const updateMaintenanceRequestSchema = z.object({
  status: z.enum(['open', 'in_progress', 'in_review', 'resolved', 'closed']),
});

export const maintenanceScheduleSchema = z.object({
  residentId: z.string().uuid(),
  title: z.string().trim().min(3).max(160),
  category: z.enum([
    'plumbing',
    'electrical',
    'appliance',
    'hvac',
    'security',
    'general',
  ]),
  description: z.string().trim().max(2000).optional().default(''),
  priority: z.enum(['low', 'normal', 'urgent']).default('normal'),
  frequency: z.enum(['weekly', 'monthly', 'quarterly', 'yearly']),
  nextDueOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const updateMaintenanceScheduleSchema = z.object({
  active: z.boolean(),
});

export const tenantPortalInvoicePaySchema = z.object({
  amount: z.coerce.number().positive().optional(),
});

export const tenantPortalInvoicePayConfirmSchema = z.object({
  reference: z.string().trim().min(6).max(100),
});

export const maintenanceMessageSchema = z.object({
  body: z.string().trim().min(1).max(2000),
});

export type TenantPortalMaintenanceRequestInput = z.infer<
  typeof tenantPortalMaintenanceRequestSchema
>;
export type UpdateMaintenanceRequestInput = z.infer<
  typeof updateMaintenanceRequestSchema
>;
export type MaintenanceMessageInput = z.infer<typeof maintenanceMessageSchema>;
export type TenantPortalInvoicePayInput = z.infer<
  typeof tenantPortalInvoicePaySchema
>;
export type TenantPortalInvoicePayConfirmInput = z.infer<
  typeof tenantPortalInvoicePayConfirmSchema
>;
export type MaintenanceScheduleInput = z.infer<
  typeof maintenanceScheduleSchema
>;
export type UpdateMaintenanceScheduleInput = z.infer<
  typeof updateMaintenanceScheduleSchema
>;

export const tenantPortalListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(8),
  search: z
    .string()
    .trim()
    .max(120)
    .optional()
    .transform((value) => value || undefined),
  from: z
    .string()
    .optional()
    .transform((value) =>
      value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : undefined,
    ),
  to: z
    .string()
    .optional()
    .transform((value) =>
      value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : undefined,
    ),
  status: z
    .string()
    .trim()
    .max(40)
    .optional()
    .transform((value) => value || undefined),
});

export type TenantPortalListQuery = z.infer<typeof tenantPortalListQuerySchema>;
