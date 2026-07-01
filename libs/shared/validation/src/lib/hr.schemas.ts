import { z } from 'zod';
import { optionalQueryBoolean } from './crm.schemas';
import { paginationSchema } from './property.schemas';

export const hrEmployeeStatusEnum = z.enum([
  'active',
  'inactive',
  'terminated',
  'on_leave',
]);

export const listHrDepartmentsSchema = paginationSchema.extend({
  search: z.string().optional(),
  isActive: optionalQueryBoolean,
});

export const createHrDepartmentSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().max(5000).optional(),
  parentId: z.string().uuid().optional().nullable(),
  isActive: z.boolean().optional(),
});

export const updateHrDepartmentSchema = createHrDepartmentSchema.partial();

export const listHrEmployeesSchema = paginationSchema.extend({
  search: z.string().optional(),
  status: hrEmployeeStatusEnum.optional(),
  departmentId: z.string().uuid().optional(),
});

export const hrEmployeeGenderEnum = z.enum(['male', 'female']);

export const hrEmployeeEmploymentTypeEnum = z.enum([
  'full_time',
  'part_time',
  'contract',
  'intern',
  'temporary',
]);

export const hrEmployeeTaxStatusEnum = z.enum([
  'registered',
  'exempt',
  'pending',
]);

export const hrEmployeePayFrequencyEnum = z.enum([
  'weekly',
  'biweekly',
  'monthly',
  'quarterly',
  'annually',
]);

const hrEmployeeSalaryFieldsSchema = {
  baseSalary: z.coerce.number().min(0).optional().nullable(),
  payFrequency: hrEmployeePayFrequencyEnum.optional().nullable(),
  salaryCurrency: z.string().length(3).optional().nullable(),
};

const hrEmployeeProfileFieldsSchema = {
  nationality: z.string().max(100).optional(),
  employmentType: hrEmployeeEmploymentTypeEnum.optional().nullable(),
  educationLevel: z.string().max(100).optional(),
  degree: z.string().max(255).optional(),
  addressLine1: z.string().max(255).optional(),
  addressLine2: z.string().max(255).optional(),
  city: z.string().max(100).optional(),
  postalCode: z.string().max(20).optional(),
  taxNumber: z.string().max(100).optional(),
  taxOffice: z.string().max(255).optional(),
  taxStatus: hrEmployeeTaxStatusEnum.optional().nullable(),
  ...hrEmployeeSalaryFieldsSchema,
};

export const createHrEmployeeSchema = z.object({
  departmentId: z.string().uuid().optional().nullable(),
  employeeNumber: z.string().max(50).optional(),
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  email: z.string().email().max(255).optional().or(z.literal('')),
  phone: z.string().max(50).optional(),
  jobTitle: z.string().max(255).optional(),
  status: hrEmployeeStatusEnum.optional(),
  hireDate: z.string().date().optional().nullable(),
  notes: z.string().max(5000).optional(),
  gender: hrEmployeeGenderEnum,
  ...hrEmployeeProfileFieldsSchema,
});

export const updateHrEmployeeSchema = createHrEmployeeSchema
  .omit({ email: true, employeeNumber: true })
  .extend({
    gender: hrEmployeeGenderEnum.optional(),
  })
  .partial();

export const uploadHrEmployeeDocumentSchema = z.object({
  type: z.enum(['profile_picture', 'resume', 'document']),
});

export const listHrEmployeeAuditLogsSchema = paginationSchema;

export const listHrEmployeeMediaSchema = paginationSchema.extend({
  folderId: z.string().uuid().optional().nullable(),
});

export const listHrEmployeeLeaveApplicationsSchema = paginationSchema;

export const listHrEmployeePayslipsSchema = paginationSchema;

export const listHrPublicHolidaysSchema = paginationSchema.extend({
  year: z.coerce.number().int().min(2000).max(2100).optional(),
});

const hrPublicHolidayBaseSchema = z.object({
  name: z.string().min(1).max(255),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

function refinePublicHolidayDateRange<
  T extends { startDate?: string; endDate?: string },
>(value: T) {
  if (value.startDate && value.endDate && value.endDate < value.startDate) {
    return false;
  }
  return true;
}

export const createHrPublicHolidaySchema = hrPublicHolidayBaseSchema.refine(
  (value) => value.endDate >= value.startDate,
  {
    message: 'End date must be on or after start date',
    path: ['endDate'],
  },
);

export const updateHrPublicHolidaySchema = hrPublicHolidayBaseSchema
  .partial()
  .refine(refinePublicHolidayDateRange, {
    message: 'End date must be on or after start date',
    path: ['endDate'],
  });

export type CreateHrDepartmentInput = z.infer<typeof createHrDepartmentSchema>;
export type UpdateHrDepartmentInput = z.infer<typeof updateHrDepartmentSchema>;
export type CreateHrEmployeeInput = z.infer<typeof createHrEmployeeSchema>;
export type UpdateHrEmployeeInput = z.infer<typeof updateHrEmployeeSchema>;
export type CreateHrPublicHolidayInput = z.infer<
  typeof createHrPublicHolidaySchema
>;
export type UpdateHrPublicHolidayInput = z.infer<
  typeof updateHrPublicHolidaySchema
>;
export type ListHrPublicHolidaysInput = z.infer<
  typeof listHrPublicHolidaysSchema
>;
