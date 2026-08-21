import { z } from 'zod';
import { paginationSchema } from './property.schemas';

export const accountingAccountTypeEnum = z.enum([
  'asset',
  'liability',
  'equity',
  'revenue',
  'expense',
]);

export const accountingJournalSourceTypeEnum = z.enum([
  'crm_invoice',
  'crm_payment',
  'manual',
  'project_expense',
  'project_income',
  'payroll_run',
  'lease_payment',
]);

export const accountingJournalStatusEnum = z.enum([
  'draft',
  'posted',
  'voided',
]);

export const accountingBankTransactionTypeEnum = z.enum([
  'deposit',
  'withdrawal',
]);

export const listAccountingJournalEntriesSchema = paginationSchema.extend({
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  sourceType: accountingJournalSourceTypeEnum.optional(),
  status: accountingJournalStatusEnum.optional(),
});

export const createAccountingAccountSchema = z.object({
  code: z.string().min(1).max(20),
  name: z.string().min(1).max(255),
  type: accountingAccountTypeEnum,
  description: z.string().max(2000).optional(),
});

export const updateAccountingAccountSchema = createAccountingAccountSchema
  .partial()
  .extend({
    isActive: z.boolean().optional(),
  });

export const accountingJournalLineSchema = z.object({
  accountId: z.string().uuid(),
  description: z.string().max(500).optional(),
  debit: z.coerce.number().min(0),
  credit: z.coerce.number().min(0),
});

export const createAccountingJournalEntrySchema = z.object({
  entryDate: z.string(),
  description: z.string().min(1).max(500),
  lines: z.array(accountingJournalLineSchema).min(2),
  status: z.enum(['draft', 'posted']).optional(),
});

export const updateAccountingJournalEntrySchema = z.object({
  entryDate: z.string().optional(),
  description: z.string().min(1).max(500).optional(),
  lines: z.array(accountingJournalLineSchema).min(2).optional(),
});

export const voidAccountingJournalEntrySchema = z.object({
  reason: z.string().min(1).max(500),
});

export const accountingReportDateRangeSchema = z.object({
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  asOf: z.string().optional(),
  accountId: z.string().uuid().optional(),
});

export const createAccountingBankAccountSchema = z.object({
  glAccountId: z.string().uuid(),
  name: z.string().min(1).max(255),
  accountNumber: z.string().max(50).optional(),
  openingBalance: z.coerce.number().optional(),
});

export const createAccountingBankTransactionSchema = z.object({
  bankAccountId: z.string().uuid(),
  transactionDate: z.string(),
  description: z.string().min(1).max(500),
  reference: z.string().max(100).optional(),
  type: accountingBankTransactionTypeEnum,
  amount: z.coerce.number().positive(),
});

export const matchBankTransactionSchema = z.object({
  journalEntryLineId: z.string().uuid(),
});

export const listBankTransactionsSchema = paginationSchema.extend({
  bankAccountId: z.string().uuid(),
  status: z.enum(['unmatched', 'matched', 'excluded']).optional(),
});

export const listAccountingPendingPostingsSchema = paginationSchema.extend({
  sourceType: z
    .enum([
      'crm_invoice',
      'crm_payment',
      'project_expense',
      'project_income',
      'payroll_run',
      'lease_payment',
    ])
    .optional(),
  search: z.string().optional(),
});

export const updateAccountingSettingsSchema = z.object({
  cashAccountId: z.string().uuid().nullable().optional(),
  accountsReceivableAccountId: z.string().uuid().nullable().optional(),
  accountsPayableAccountId: z.string().uuid().nullable().optional(),
  revenueAccountId: z.string().uuid().nullable().optional(),
  vatAccountId: z.string().uuid().nullable().optional(),
  taxAccountId: z.string().uuid().nullable().optional(),
  discountAccountId: z.string().uuid().nullable().optional(),
  expenseAccountId: z.string().uuid().nullable().optional(),
  salaryAccountId: z.string().uuid().nullable().optional(),
  costOfGoodsSoldAccountId: z.string().uuid().nullable().optional(),
});

export type CreateAccountingAccountInput = z.infer<
  typeof createAccountingAccountSchema
>;
export type UpdateAccountingAccountInput = z.infer<
  typeof updateAccountingAccountSchema
>;
export type CreateAccountingJournalEntryInput = z.infer<
  typeof createAccountingJournalEntrySchema
>;
export type UpdateAccountingJournalEntryInput = z.infer<
  typeof updateAccountingJournalEntrySchema
>;
export type CreateAccountingBankAccountInput = z.infer<
  typeof createAccountingBankAccountSchema
>;
export type CreateAccountingBankTransactionInput = z.infer<
  typeof createAccountingBankTransactionSchema
>;
export type UpdateAccountingSettingsInput = z.infer<
  typeof updateAccountingSettingsSchema
>;
