import { z } from 'zod';
import { paginationSchema } from './property.schemas';

export const payrollRunStatusEnum = z.enum([
  'draft',
  'processed',
  'approved',
  'paid',
  'cancelled',
]);

export const listPayrollRunsSchema = paginationSchema.extend({
  status: payrollRunStatusEnum.optional(),
});

export const createPayrollRunSchema = z
  .object({
    periodStart: z.string().date(),
    periodEnd: z.string().date(),
    payDate: z.string().date(),
    label: z.string().max(255).optional(),
    description: z.string().max(255).optional(),
    notes: z.string().max(5000).optional(),
  })
  .refine((value) => value.periodEnd >= value.periodStart, {
    message: 'Period end must be on or after period start',
    path: ['periodEnd'],
  });

export const payrollTaxMethodEnum = z.enum(['progressive']);
export const payrollPayFrequencyEnum = z.enum(['monthly', 'weekly', 'biweekly']);
export const payrollPensionCalcBaseEnum = z.enum([
  'basic',
  'basic_transport_housing',
]);

export const updatePayrollSettingsSchema = z.object({
  taxRegime: z.literal('nta_2026').optional(),
  taxMethod: payrollTaxMethodEnum.optional(),
  payFrequency: payrollPayFrequencyEnum.optional(),
  pensionCalcBase: payrollPensionCalcBaseEnum.optional(),
  enablePension: z.coerce.boolean().optional(),
  enableNhf: z.coerce.boolean().optional(),
  enableNhis: z.coerce.boolean().optional(),
  minimumWageMonthly: z.coerce.number().min(0).optional(),
  pensionEmployeeRate: z.coerce.number().min(0).max(1).optional(),
  pensionEmployerRate: z.coerce.number().min(0).max(1).optional(),
  nhfRate: z.coerce.number().min(0).max(1).optional(),
  nhisEmployeeRate: z.coerce.number().min(0).max(1).optional(),
  glSalaryExpense: z.string().max(100).nullable().optional(),
  glSalaryPayable: z.string().max(100).nullable().optional(),
  glPayePayable: z.string().max(100).nullable().optional(),
  glPensionPayable: z.string().max(100).nullable().optional(),
  glNhfPayable: z.string().max(100).nullable().optional(),
  glNhisPayable: z.string().max(100).nullable().optional(),
});

export const listPayrollPayslipsSchema = paginationSchema.extend({
  employeeId: z.string().uuid().optional(),
  payrollRunId: z.string().uuid().optional(),
});

export const createPayrollTaxBandSchema = z.object({
  minAnnual: z.coerce.number().min(0),
  maxAnnual: z.coerce.number().min(0).nullable().optional(),
  rate: z.coerce.number().min(0).max(1),
  sortOrder: z.coerce.number().int().min(0).optional(),
  description: z.string().max(255).optional(),
  isActive: z.coerce.boolean().optional(),
});

export const updatePayrollTaxBandSchema = createPayrollTaxBandSchema.partial();

export const payrollReliefTypeEnum = z.enum([
  'fixed',
  'percentage_gross',
  'percentage_basic',
]);

export const createPayrollTaxReliefSchema = z.object({
  name: z.string().min(1).max(150),
  code: z.string().min(1).max(50),
  reliefType: payrollReliefTypeEnum,
  value: z.coerce.number().min(0),
  annualCap: z.coerce.number().min(0).nullable().optional(),
  description: z.string().max(2000).optional(),
  sortOrder: z.coerce.number().int().min(0).optional(),
  isActive: z.coerce.boolean().optional(),
});

export const updatePayrollTaxReliefSchema = createPayrollTaxReliefSchema.partial();

export const payrollDeductionCalcBaseEnum = z.enum([
  'basic',
  'gross',
  'basic_transport_housing',
]);

export const createPayrollStatutoryDeductionSchema = z.object({
  name: z.string().min(1).max(150),
  code: z.string().min(1).max(50),
  employeeRate: z.coerce.number().min(0).max(1),
  employerRate: z.coerce.number().min(0).max(1).optional(),
  calcBase: payrollDeductionCalcBaseEnum,
  monthlyCap: z.coerce.number().min(0).nullable().optional(),
  description: z.string().max(2000).optional(),
  isActive: z.coerce.boolean().optional(),
});

export const updatePayrollStatutoryDeductionSchema =
  createPayrollStatutoryDeductionSchema.partial();

export const salaryComponentTypeEnum = z.enum(['allowance', 'deduction']);
export const salaryComponentCalcEnum = z.enum([
  'fixed',
  'percent_gross',
  'percent_basic',
]);

export const salaryStructureComponentSchema = z.object({
  name: z.string().min(1).max(100),
  componentType: salaryComponentTypeEnum,
  calcMethod: salaryComponentCalcEnum,
  value: z.coerce.number().min(0),
  taxable: z.coerce.boolean().optional(),
  sortOrder: z.coerce.number().int().min(0).optional(),
});

export const createSalaryStructureSchema = z.object({
  employeeId: z.string().uuid(),
  effectiveDate: z.string().date(),
  basicSalary: z.coerce.number().min(0),
  notes: z.string().max(5000).optional(),
  status: z.enum(['active', 'inactive']).optional(),
  components: z.array(salaryStructureComponentSchema).optional(),
});

export const updateSalaryStructureSchema = createSalaryStructureSchema.partial();

export const listSalaryStructuresSchema = paginationSchema.extend({
  search: z.string().max(100).optional(),
});

export const listPayrollEmployeesSchema = paginationSchema.extend({
  search: z.string().max(100).optional(),
});

export const simulatePayeSchema = z.object({
  basicSalary: z.coerce.number().min(0),
  housingAllowance: z.coerce.number().min(0).optional(),
  transportAllowance: z.coerce.number().min(0).optional(),
  otherAllowances: z.coerce.number().min(0).optional(),
  annualRentPaid: z.coerce.number().min(0).optional(),
  nhfEnabled: z.coerce.boolean().optional(),
  nhisEnabled: z.coerce.boolean().optional(),
});

export type CreatePayrollRunInput = z.infer<typeof createPayrollRunSchema>;
export type UpdatePayrollSettingsInput = z.infer<
  typeof updatePayrollSettingsSchema
>;
export type CreatePayrollTaxBandInput = z.infer<typeof createPayrollTaxBandSchema>;
export type UpdatePayrollTaxBandInput = z.infer<typeof updatePayrollTaxBandSchema>;
export type CreatePayrollTaxReliefInput = z.infer<typeof createPayrollTaxReliefSchema>;
export type UpdatePayrollTaxReliefInput = z.infer<typeof updatePayrollTaxReliefSchema>;
export type CreatePayrollStatutoryDeductionInput = z.infer<
  typeof createPayrollStatutoryDeductionSchema
>;
export type UpdatePayrollStatutoryDeductionInput = z.infer<
  typeof updatePayrollStatutoryDeductionSchema
>;
export type CreateSalaryStructureInput = z.infer<typeof createSalaryStructureSchema>;
export type UpdateSalaryStructureInput = z.infer<typeof updateSalaryStructureSchema>;
export type SimulatePayeInput = z.infer<typeof simulatePayeSchema>;
