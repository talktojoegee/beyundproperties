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
  housingAllowance: z.coerce.number().min(0).optional().nullable(),
  transportAllowance: z.coerce.number().min(0).optional().nullable(),
  annualRentPaid: z.coerce.number().min(0).optional().nullable(),
  nhfEnabled: z.boolean().optional(),
  nhisEnabled: z.boolean().optional(),
  payFrequency: hrEmployeePayFrequencyEnum.optional().nullable(),
  salaryCurrency: z.string().length(3).optional().nullable(),
  accountName: z.string().max(255).optional(),
  bankName: z.string().max(255).optional(),
  accountNumber: z.string().max(50).optional(),
  sortCode: z.string().max(50).optional(),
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
  sendInviteEmail: z.boolean().optional().default(true),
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

const workTimeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:mm format (e.g. 09:00)');

const ipOrCidrSchema = z
  .string()
  .trim()
  .min(7)
  .max(45)
  .refine(
    (value) =>
      /^(\d{1,3}\.){3}\d{1,3}(\/\d{1,2})?$/.test(value) ||
      value === '::1' ||
      value === '127.0.0.1',
    'Enter a valid IPv4 address or CIDR (e.g. 192.168.1.0/24)',
  );

export const updateHrAttendanceSettingsSchema = z
  .object({
    workDayStart: workTimeSchema.optional(),
    workDayEnd: workTimeSchema.optional(),
    timezone: z.string().min(1).max(64).optional(),
    allowRemoteAttendance: z.boolean().optional(),
    allowedIpAddresses: z.array(ipOrCidrSchema).optional(),
    enforceWorkHours: z.boolean().optional(),
  })
  .refine(
    (value) => {
      if (!value.workDayStart || !value.workDayEnd) return true;
      const [sh, sm] = value.workDayStart.split(':').map(Number);
      const [eh, em] = value.workDayEnd.split(':').map(Number);
      return eh * 60 + em > sh * 60 + sm;
    },
    {
      message: 'Work day end must be after work day start',
      path: ['workDayEnd'],
    },
  );

export type UpdateHrAttendanceSettingsInput = z.infer<
  typeof updateHrAttendanceSettingsSchema
>;

export const hrAttendanceEntryStatusEnum = z.enum(['open', 'closed']);

export const hrAttendanceEntriesFilterSchema = z.object({
  status: hrAttendanceEntryStatusEnum.optional(),
  employeeId: z.string().uuid().optional(),
  departmentId: z.string().uuid().optional(),
  search: z.string().trim().max(100).optional(),
  dateFrom: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  dateTo: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

export const listHrAttendanceEntriesSchema = paginationSchema.extend(
  hrAttendanceEntriesFilterSchema.shape,
);

export const exportHrAttendanceSchema = hrAttendanceEntriesFilterSchema.extend({
  format: z.enum(['pdf', 'xlsx']),
});

export type HrAttendanceEntriesFilterInput = z.infer<
  typeof hrAttendanceEntriesFilterSchema
>;

export type ListHrAttendanceEntriesInput = z.infer<
  typeof listHrAttendanceEntriesSchema
>;

export type ExportHrAttendanceInput = z.infer<typeof exportHrAttendanceSchema>;
