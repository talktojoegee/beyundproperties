'use client';

import {
  HR_EMPLOYEE_GENDERS,
  HR_EMPLOYEE_STATUSES,
  HR_EMPLOYMENT_TYPES,
  HR_PAY_FREQUENCIES,
  HR_TAX_STATUSES,
} from '@saas/constants';
import {
  CurrencyInput,
  Input,
  Label,
  SearchableSelect,
  Textarea,
} from '@saas/ui';
import type {
  CreateHrEmployeeInput,
  UpdateHrEmployeeInput,
} from '@saas/validation';
import type { ReactNode } from 'react';
import type {
  FieldErrors,
  UseFormRegister,
  UseFormSetValue,
  UseFormWatch,
} from 'react-hook-form';

type EmployeeFormValues = CreateHrEmployeeInput | UpdateHrEmployeeInput;

function FormSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-5 dark:border-slate-800 dark:bg-slate-900/40">
      <div className="mb-4">
        <h3 className="font-semibold text-slate-900 dark:text-slate-100">
          {title}
        </h3>
        {description ? (
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        ) : null}
      </div>
      <div className="grid gap-4 md:grid-cols-2">{children}</div>
    </section>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-sm text-red-600">{message}</p>;
}

export function EmployeeFormSections({
  register,
  errors,
  setValue,
  watch,
  departmentOptions,
  mode = 'create',
}: {
  register: UseFormRegister<EmployeeFormValues>;
  errors: FieldErrors<EmployeeFormValues>;
  setValue: UseFormSetValue<EmployeeFormValues>;
  watch: UseFormWatch<EmployeeFormValues>;
  departmentOptions: { value: string; label: string }[];
  mode?: 'create' | 'edit';
}) {
  const isEdit = mode === 'edit';

  return (
    <div className="space-y-6">
      <FormSection
        title="Profile"
        description="Basic identity and contact details shown on the employee profile."
      >
        <div>
          <Label htmlFor="firstName">First name</Label>
          <Input id="firstName" placeholder="Jane" {...register('firstName')} />
          <FieldError message={errors.firstName?.message} />
        </div>
        <div>
          <Label htmlFor="lastName">Last name</Label>
          <Input id="lastName" placeholder="Doe" {...register('lastName')} />
          <FieldError message={errors.lastName?.message} />
        </div>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            placeholder="you@company.com"
            readOnly={isEdit}
            disabled={isEdit}
            className={
              isEdit
                ? 'cursor-not-allowed bg-slate-100 dark:bg-slate-800'
                : undefined
            }
            {...register('email')}
          />
          {isEdit ? (
            <p className="mt-1 text-xs text-slate-500">
              Email cannot be changed after the employee is created.
            </p>
          ) : null}
          <FieldError message={errors.email?.message} />
        </div>
        <div>
          <Label htmlFor="phone">Mobile phone</Label>
          <Input
            id="phone"
            placeholder="+234 800 000 0000"
            {...register('phone')}
          />
        </div>
        <div>
          <Label>Gender</Label>
          <SearchableSelect
            value={watch('gender') ?? ''}
            onChange={(value) =>
              setValue('gender', value as EmployeeFormValues['gender'], {
                shouldValidate: true,
              })
            }
            options={HR_EMPLOYEE_GENDERS.map((item) => ({
              value: item.value,
              label: item.label,
            }))}
            name="gender"
            label="Gender"
            placeholder="Select gender"
          />
          <FieldError message={errors.gender?.message} />
        </div>
        <div>
          <Label htmlFor="nationality">Nationality</Label>
          <Input
            id="nationality"
            placeholder="e.g. Singapore"
            {...register('nationality')}
          />
        </div>
        <div>
          <Label htmlFor="employeeNumber">Employee number</Label>
          <Input
            id="employeeNumber"
            placeholder="e.g. EMP-001"
            readOnly={isEdit}
            disabled={isEdit}
            className={
              isEdit
                ? 'cursor-not-allowed bg-slate-100 dark:bg-slate-800'
                : undefined
            }
            {...register('employeeNumber')}
          />
          {isEdit ? (
            <p className="mt-1 text-xs text-slate-500">
              Employee number cannot be changed after creation.
            </p>
          ) : null}
        </div>
        <div>
          <Label>Status</Label>
          <SearchableSelect
            value={watch('status') ?? 'active'}
            onChange={(value) =>
              setValue('status', value as EmployeeFormValues['status'])
            }
            options={HR_EMPLOYEE_STATUSES.map((item) => ({
              value: item.value,
              label: item.label,
            }))}
            name="status"
            label="Status"
            placeholder="Select status"
          />
        </div>
        <div>
          <Label htmlFor="hireDate">Hire date</Label>
          <Input id="hireDate" type="date" {...register('hireDate')} />
        </div>
        <div>
          <Label>Employment type</Label>
          <SearchableSelect
            value={watch('employmentType') ?? ''}
            onChange={(value) =>
              setValue(
                'employmentType',
                (value || null) as EmployeeFormValues['employmentType'],
              )
            }
            options={[
              { value: '', label: 'Not specified' },
              ...HR_EMPLOYMENT_TYPES.map((item) => ({
                value: item.value,
                label: item.label,
              })),
            ]}
            name="employmentType"
            label="Employment type"
            placeholder="Select employment type"
          />
        </div>
      </FormSection>

      <FormSection
        title="Professional information"
        description="Role, education, and work-related notes."
      >
        <div>
          <Label htmlFor="jobTitle">Job title</Label>
          <Input
            id="jobTitle"
            placeholder="e.g. Junior Technician"
            {...register('jobTitle')}
          />
        </div>
        <div>
          <Label>Department</Label>
          <SearchableSelect
            value={watch('departmentId') ?? ''}
            onChange={(value) => setValue('departmentId', value || null)}
            options={departmentOptions}
            name="departmentId"
            label="Department"
            placeholder="Select department"
          />
        </div>
        <div>
          <Label htmlFor="educationLevel">Level of education</Label>
          <Input
            id="educationLevel"
            placeholder="e.g. Higher education"
            {...register('educationLevel')}
          />
        </div>
        <div>
          <Label htmlFor="degree">Degree</Label>
          <Input
            id="degree"
            placeholder="e.g. Electrical engineering"
            {...register('degree')}
          />
        </div>
        <div className="md:col-span-2">
          <Label htmlFor="notes">Notes</Label>
          <Textarea
            id="notes"
            rows={4}
            placeholder="Internal notes about role, skills, or onboarding…"
            {...register('notes')}
          />
        </div>
      </FormSection>

      <FormSection
        title="Salary information"
        description="Compensation details used for payroll and employee profiles."
      >
        <div>
          <Label htmlFor="baseSalary">Base salary</Label>
          <CurrencyInput
            id="baseSalary"
            placeholder="e.g. 250000"
            currencySymbol="₦"
            value={watch('baseSalary') ?? undefined}
            onValueChange={(value) =>
              setValue('baseSalary', Number.isFinite(value) ? value : null, {
                shouldValidate: true,
              })
            }
          />
          <FieldError message={errors.baseSalary?.message} />
        </div>
        <div>
          <Label>Pay frequency</Label>
          <SearchableSelect
            value={watch('payFrequency') ?? ''}
            onChange={(value) =>
              setValue(
                'payFrequency',
                (value || null) as EmployeeFormValues['payFrequency'],
              )
            }
            options={[
              { value: '', label: 'Not specified' },
              ...HR_PAY_FREQUENCIES.map((item) => ({
                value: item.value,
                label: item.label,
              })),
            ]}
            name="payFrequency"
            label="Pay frequency"
            placeholder="Select pay frequency"
          />
        </div>
        <div>
          <Label htmlFor="salaryCurrency">Currency</Label>
          <Input
            id="salaryCurrency"
            placeholder="e.g. NGN"
            maxLength={3}
            {...register('salaryCurrency')}
          />
        </div>
      </FormSection>

      <FormSection
        title="Home address"
        description="Residential address for HR records."
      >
        <div className="md:col-span-2">
          <Label htmlFor="addressLine1">Address</Label>
          <Input
            id="addressLine1"
            placeholder="e.g. 12 Garden City Road"
            {...register('addressLine1')}
          />
        </div>
        <div className="md:col-span-2">
          <Label htmlFor="addressLine2">Address (cont.)</Label>
          <Input
            id="addressLine2"
            placeholder="e.g. Apartment 4B"
            {...register('addressLine2')}
          />
        </div>
        <div>
          <Label htmlFor="city">City</Label>
          <Input id="city" placeholder="e.g. Lagos" {...register('city')} />
        </div>
        <div>
          <Label htmlFor="postalCode">Postal code</Label>
          <Input
            id="postalCode"
            placeholder="e.g. 101233"
            {...register('postalCode')}
          />
        </div>
      </FormSection>

      <FormSection
        title="Tax information"
        description="Tax registration details for payroll and compliance."
      >
        <div>
          <Label htmlFor="taxNumber">Tax number</Label>
          <Input
            id="taxNumber"
            placeholder="e.g. 84739234"
            {...register('taxNumber')}
          />
        </div>
        <div>
          <Label htmlFor="taxOffice">Tax office</Label>
          <Input
            id="taxOffice"
            placeholder="e.g. State Internal Revenue Service"
            {...register('taxOffice')}
          />
        </div>
        <div>
          <Label>Tax status</Label>
          <SearchableSelect
            value={watch('taxStatus') ?? ''}
            onChange={(value) =>
              setValue(
                'taxStatus',
                (value || null) as EmployeeFormValues['taxStatus'],
              )
            }
            options={[
              { value: '', label: 'Not specified' },
              ...HR_TAX_STATUSES.map((item) => ({
                value: item.value,
                label: item.label,
              })),
            ]}
            name="taxStatus"
            label="Tax status"
            placeholder="Select tax status"
          />
        </div>
      </FormSection>
    </div>
  );
}

export function normalizeEmployeeFormInput<T extends CreateHrEmployeeInput>(
  values: T,
): T {
  return {
    ...values,
    departmentId: values.departmentId || null,
    email: values.email || undefined,
    hireDate: values.hireDate || null,
    gender: values.gender,
    employmentType: values.employmentType || null,
    taxStatus: values.taxStatus || null,
    payFrequency: values.payFrequency || null,
    salaryCurrency: values.salaryCurrency?.trim() || 'NGN',
  };
}

export function normalizeEmployeeUpdateInput<T extends UpdateHrEmployeeInput>(
  values: T,
): T {
  const { email: _email, employeeNumber: _employeeNumber, ...rest } = values;
  return {
    ...rest,
    departmentId: rest.departmentId || null,
    hireDate: rest.hireDate || null,
    employmentType: rest.employmentType || null,
    taxStatus: rest.taxStatus || null,
    payFrequency: rest.payFrequency || null,
    salaryCurrency: rest.salaryCurrency?.trim() || 'NGN',
  } as T;
}
