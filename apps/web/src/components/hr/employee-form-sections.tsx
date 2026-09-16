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
  DatePicker,
  Dialog,
  Input,
  Label,
  SearchableSelect,
  Textarea,
  Button,
} from '@saas/ui';
import { useCreateHrDepartment } from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { useEffect, useMemo, useState } from 'react';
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

function OptionalFormSection({
  title,
  description,
  addLabel,
  expanded,
  onExpand,
  onCollapse,
  children,
}: {
  title: string;
  description: string;
  addLabel: string;
  expanded: boolean;
  onExpand: () => void;
  onCollapse: () => void;
  children: ReactNode;
}) {
  if (!expanded) {
    return (
      <section className="rounded-xl border border-dashed border-slate-300/90 bg-white/60 p-5 dark:border-slate-700 dark:bg-slate-900/20">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
              {title}
            </h3>
            <p className="mt-1 text-sm text-slate-500">{description}</p>
          </div>
          <Button
            type="button"
            variant="outline"
            className="shrink-0"
            onClick={onExpand}
          >
            {addLabel}
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-5 dark:border-slate-800 dark:bg-slate-900/40">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h3 className="font-semibold text-slate-900 dark:text-slate-100">
            {title}
          </h3>
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        </div>
        <button
          type="button"
          onClick={onCollapse}
          className="shrink-0 text-sm font-medium text-slate-500 transition hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
        >
          Hide section
        </button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">{children}</div>
    </section>
  );
}

function hasText(value: unknown): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}

function hasNumber(value: unknown): boolean {
  return typeof value === 'number' && Number.isFinite(value);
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
  const [departmentDialogOpen, setDepartmentDialogOpen] = useState(false);
  const [departmentName, setDepartmentName] = useState('');
  const [departmentError, setDepartmentError] = useState<string | null>(null);
  const createDepartment = useCreateHrDepartment();

  const watchedProfessional = {
    jobTitle: watch('jobTitle'),
    departmentId: watch('departmentId'),
    educationLevel: watch('educationLevel'),
    degree: watch('degree'),
    notes: watch('notes'),
  };
  const watchedSalary = {
    baseSalary: watch('baseSalary'),
    housingAllowance: watch('housingAllowance'),
    transportAllowance: watch('transportAllowance'),
    payFrequency: watch('payFrequency'),
    salaryCurrency: watch('salaryCurrency'),
    accountName: watch('accountName'),
    bankName: watch('bankName'),
    accountNumber: watch('accountNumber'),
    sortCode: watch('sortCode'),
  };
  const watchedTax = {
    annualRentPaid: watch('annualRentPaid'),
    nhfEnabled: watch('nhfEnabled'),
    nhisEnabled: watch('nhisEnabled'),
    taxNumber: watch('taxNumber'),
    taxOffice: watch('taxOffice'),
    taxStatus: watch('taxStatus'),
  };

  const hasProfessionalDetails = useMemo(
    () =>
      hasText(watchedProfessional.jobTitle) ||
      hasText(watchedProfessional.departmentId) ||
      hasText(watchedProfessional.educationLevel) ||
      hasText(watchedProfessional.degree) ||
      hasText(watchedProfessional.notes),
    [watchedProfessional],
  );
  const hasSalaryDetails = useMemo(
    () =>
      hasNumber(watchedSalary.baseSalary) ||
      hasNumber(watchedSalary.housingAllowance) ||
      hasNumber(watchedSalary.transportAllowance) ||
      hasText(watchedSalary.payFrequency) ||
      (hasText(watchedSalary.salaryCurrency) &&
        String(watchedSalary.salaryCurrency).trim().toUpperCase() !== 'NGN') ||
      hasText(watchedSalary.accountName) ||
      hasText(watchedSalary.bankName) ||
      hasText(watchedSalary.accountNumber) ||
      hasText(watchedSalary.sortCode),
    [watchedSalary],
  );
  const hasTaxDetails = useMemo(
    () =>
      hasNumber(watchedTax.annualRentPaid) ||
      watchedTax.nhfEnabled === true ||
      watchedTax.nhisEnabled === true ||
      hasText(watchedTax.taxNumber) ||
      hasText(watchedTax.taxOffice) ||
      hasText(watchedTax.taxStatus),
    [watchedTax],
  );

  const [showProfessional, setShowProfessional] = useState(
    () => isEdit && hasProfessionalDetails,
  );
  const [showSalary, setShowSalary] = useState(
    () => isEdit && hasSalaryDetails,
  );
  const [showTax, setShowTax] = useState(() => isEdit && hasTaxDetails);

  useEffect(() => {
    if (!isEdit) return;
    if (hasProfessionalDetails) setShowProfessional(true);
    if (hasSalaryDetails) setShowSalary(true);
    if (hasTaxDetails) setShowTax(true);
  }, [isEdit, hasProfessionalDetails, hasSalaryDetails, hasTaxDetails]);

  const createDepartmentDisabled =
    !departmentName.trim() || createDepartment.isPending;
  const normalizedDepartmentName = useMemo(
    () => departmentName.trim(),
    [departmentName],
  );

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
          <DatePicker
            id="hireDate"
            value={watch('hireDate') ?? ''}
            onChange={(value) =>
              setValue('hireDate', value || null, { shouldValidate: true })
            }
            placeholder="Select hire date"
          />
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
        {!isEdit ? (
          <div className="md:col-span-2">
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-white/70 p-3 text-sm text-slate-700 shadow-sm transition hover:bg-white dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-200 dark:hover:bg-slate-900/70">
              <input
                type="checkbox"
                className="mt-1 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500/20 dark:border-slate-700"
                defaultChecked
                {...register('sendInviteEmail')}
              />
              <span>
                <span className="block font-medium text-slate-900 dark:text-slate-100">
                  Send invite email
                </span>
                <span className="mt-0.5 block text-xs text-slate-500">
                  Sends the employee their profile details and login
                  credentials.
                </span>
              </span>
            </label>
          </div>
        ) : null}
      </FormSection>

      <OptionalFormSection
        title="Professional information"
        description="Optional — role, education, and work-related notes."
        addLabel="Add professional information"
        expanded={showProfessional}
        onExpand={() => setShowProfessional(true)}
        onCollapse={() => setShowProfessional(false)}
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
          <div className="flex items-center justify-between gap-2">
            <Label>Department</Label>
            <button
              type="button"
              onClick={() => {
                setDepartmentError(null);
                setDepartmentName('');
                setDepartmentDialogOpen(true);
              }}
              className="text-xs font-medium text-brand-700 hover:underline dark:text-brand-300"
            >
              Add department
            </button>
          </div>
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
      </OptionalFormSection>

      <OptionalFormSection
        title="Salary information"
        description="Optional — compensation and bank details for payroll."
        addLabel="Add salary information"
        expanded={showSalary}
        onExpand={() => setShowSalary(true)}
        onCollapse={() => setShowSalary(false)}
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
          <Label htmlFor="housingAllowance">Housing allowance</Label>
          <CurrencyInput
            id="housingAllowance"
            placeholder="e.g. 50000"
            currencySymbol="₦"
            value={watch('housingAllowance') ?? undefined}
            onValueChange={(value) =>
              setValue(
                'housingAllowance',
                Number.isFinite(value) ? value : null,
                { shouldValidate: true },
              )
            }
          />
        </div>
        <div>
          <Label htmlFor="transportAllowance">Transport allowance</Label>
          <CurrencyInput
            id="transportAllowance"
            placeholder="e.g. 25000"
            currencySymbol="₦"
            value={watch('transportAllowance') ?? undefined}
            onValueChange={(value) =>
              setValue(
                'transportAllowance',
                Number.isFinite(value) ? value : null,
                { shouldValidate: true },
              )
            }
          />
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

        <div className="md:col-span-2 mt-2">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
            Bank details
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Used for salary payments to this employee.
          </p>
        </div>

        <div>
          <Label htmlFor="accountName">Account name</Label>
          <Input
            id="accountName"
            placeholder="e.g. Jane Doe"
            {...register('accountName')}
          />
        </div>
        <div>
          <Label htmlFor="bankName">Bank</Label>
          <Input
            id="bankName"
            placeholder="e.g. Access Bank"
            {...register('bankName')}
          />
        </div>
        <div>
          <Label htmlFor="accountNumber">Account number</Label>
          <Input
            id="accountNumber"
            placeholder="e.g. 0123456789"
            {...register('accountNumber')}
          />
        </div>
        <div>
          <Label htmlFor="sortCode">Sort code (optional)</Label>
          <Input
            id="sortCode"
            placeholder="e.g. 12-34-56"
            {...register('sortCode')}
          />
        </div>
      </OptionalFormSection>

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

      <OptionalFormSection
        title="Tax information"
        description="Optional — Nigeria Tax Act 2025 (NTA 2026) PAYE and statutory deductions."
        addLabel="Add tax information"
        expanded={showTax}
        onExpand={() => setShowTax(true)}
        onCollapse={() => setShowTax(false)}
      >
        <div>
          <Label htmlFor="annualRentPaid">Annual rent paid (NGN)</Label>
          <CurrencyInput
            id="annualRentPaid"
            placeholder="e.g. 1200000"
            currencySymbol="₦"
            value={watch('annualRentPaid') ?? undefined}
            onValueChange={(value) =>
              setValue(
                'annualRentPaid',
                Number.isFinite(value) ? value : null,
                { shouldValidate: true },
              )
            }
          />
          <p className="mt-1 text-xs text-slate-500">
            Used for rent relief (20% capped at ₦500,000/year under NTA 2026).
          </p>
        </div>
        <div className="flex flex-col gap-3 md:col-span-2">
          <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
            <input type="checkbox" {...register('nhfEnabled')} />
            Deduct NHF (2.5% of gross)
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
            <input type="checkbox" {...register('nhisEnabled')} />
            Deduct NHIS (5% of basic salary)
          </label>
        </div>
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
      </OptionalFormSection>

      <Dialog
        open={departmentDialogOpen}
        onClose={() => setDepartmentDialogOpen(false)}
        title="Add department"
        description="Create a new department and select it for this employee."
      >
        <div className="space-y-4">
          <div>
            <Label htmlFor="departmentName">Department name</Label>
            <Input
              id="departmentName"
              value={departmentName}
              onChange={(event) => setDepartmentName(event.target.value)}
              placeholder="e.g. Operations"
            />
          </div>
          {departmentError ? (
            <p className="text-sm text-red-600">{departmentError}</p>
          ) : null}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDepartmentDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              loading={createDepartment.isPending}
              disabled={createDepartmentDisabled}
              onClick={async () => {
                setDepartmentError(null);
                try {
                  const created = await createDepartment.mutateAsync({
                    name: normalizedDepartmentName,
                  });
                  setValue('departmentId', created.id, {
                    shouldValidate: true,
                  });
                  setDepartmentDialogOpen(false);
                } catch (error) {
                  setDepartmentError(
                    error instanceof ApiError
                      ? error.message
                      : 'Failed to create department',
                  );
                }
              }}
            >
              Create department
            </Button>
          </div>
        </div>
      </Dialog>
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
    sendInviteEmail: values.sendInviteEmail !== false,
    accountName: values.accountName?.trim() || undefined,
    bankName: values.bankName?.trim() || undefined,
    accountNumber: values.accountNumber?.trim() || undefined,
    sortCode: values.sortCode?.trim() || undefined,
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
    accountName: rest.accountName?.trim() || undefined,
    bankName: rest.bankName?.trim() || undefined,
    accountNumber: rest.accountNumber?.trim() || undefined,
    sortCode: rest.sortCode?.trim() || undefined,
  } as T;
}
