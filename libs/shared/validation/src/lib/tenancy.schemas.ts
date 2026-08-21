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

export type CreateLeasePaymentInput = z.infer<typeof createLeasePaymentSchema>;
export type SendTenantReminderInput = z.infer<typeof sendTenantReminderSchema>;
export type UpdateTenancySettingsInput = z.infer<
  typeof updateTenancySettingsSchema
>;
