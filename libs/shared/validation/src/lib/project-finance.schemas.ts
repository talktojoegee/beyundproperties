import { z } from 'zod';
import { paginationSchema } from './property.schemas';

export const projectExpensePaymentMethodEnum = z.enum(['accrual', 'cash']);

export const projectExpenseStatusEnum = z.enum(['draft', 'approved', 'void']);

export const projectIncomeStatusEnum = z.enum(['draft', 'received', 'void']);

export const listProjectExpensesSchema = paginationSchema.extend({
  projectId: z.string().uuid().optional(),
  status: projectExpenseStatusEnum.optional(),
});

export const listProjectIncomesSchema = paginationSchema.extend({
  projectId: z.string().uuid().optional(),
  status: projectIncomeStatusEnum.optional(),
});

export const createProjectExpenseSchema = z.object({
  description: z.string().min(1).max(500),
  vendorName: z.string().max(255).optional(),
  amount: z.coerce.number().positive(),
  expenseDate: z.string().date(),
  paymentMethod: projectExpensePaymentMethodEnum.optional(),
  expenseAccountId: z.string().uuid().optional(),
  notes: z.string().max(5000).optional(),
});

export const updateProjectExpenseSchema = createProjectExpenseSchema.partial();

export const createProjectIncomeSchema = z.object({
  description: z.string().min(1).max(500),
  payerName: z.string().max(255).optional(),
  amount: z.coerce.number().positive(),
  incomeDate: z.string().date(),
  revenueAccountId: z.string().uuid().optional(),
  notes: z.string().max(5000).optional(),
});

export const updateProjectIncomeSchema = createProjectIncomeSchema.partial();

export type CreateProjectExpenseInput = z.infer<typeof createProjectExpenseSchema>;
export type UpdateProjectExpenseInput = z.infer<typeof updateProjectExpenseSchema>;
export type CreateProjectIncomeInput = z.infer<typeof createProjectIncomeSchema>;
export type UpdateProjectIncomeInput = z.infer<typeof updateProjectIncomeSchema>;
