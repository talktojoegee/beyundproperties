'use client';

import {
  useHrDepartmentsAll,
  useHrEmployee,
  useUpdateHrEmployee,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { Badge, Button, Card, CardBody } from '@saas/ui';
import {
  UpdateHrEmployeeInput,
  updateHrEmployeeSchema,
} from '@saas/validation';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  EmployeeFormSections,
  normalizeEmployeeUpdateInput,
} from '../../../../../../components/hr/employee-form-sections';
import { EmployeeDocumentUpload } from '../../../../../../components/hr/employee-document-upload';
import { HrAddonGate } from '../../../../../../components/hr/hr-addon-gate';

export default function HrEmployeeEditPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const { data: employee, isLoading } = useHrEmployee(params.id);
  const { data: departments } = useHrDepartmentsAll();
  const updateEmployee = useUpdateHrEmployee();

  const departmentOptions = useMemo(
    () => [
      { value: '', label: 'No department' },
      ...(departments?.map((dept) => ({
        value: dept.id,
        label: dept.name,
      })) ?? []),
    ],
    [departments],
  );

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<UpdateHrEmployeeInput>({
    resolver: zodResolver(updateHrEmployeeSchema),
  });

  useEffect(() => {
    if (employee) {
      reset({
        firstName: employee.firstName,
        lastName: employee.lastName,
        employeeNumber: employee.employeeNumber ?? undefined,
        email: employee.email ?? '',
        phone: employee.phone ?? undefined,
        jobTitle: employee.jobTitle ?? undefined,
        departmentId: employee.departmentId,
        status: employee.status as UpdateHrEmployeeInput['status'],
        hireDate: employee.hireDate ?? undefined,
        notes: employee.notes ?? undefined,
        gender:
          (employee.gender as UpdateHrEmployeeInput['gender']) ?? undefined,
        nationality: employee.nationality ?? undefined,
        employmentType:
          (employee.employmentType as UpdateHrEmployeeInput['employmentType']) ??
          null,
        educationLevel: employee.educationLevel ?? undefined,
        degree: employee.degree ?? undefined,
        addressLine1: employee.addressLine1 ?? undefined,
        addressLine2: employee.addressLine2 ?? undefined,
        city: employee.city ?? undefined,
        postalCode: employee.postalCode ?? undefined,
        taxNumber: employee.taxNumber ?? undefined,
        taxOffice: employee.taxOffice ?? undefined,
        taxStatus:
          (employee.taxStatus as UpdateHrEmployeeInput['taxStatus']) ?? null,
        baseSalary: employee.baseSalary ?? null,
        housingAllowance: employee.housingAllowance ?? null,
        transportAllowance: employee.transportAllowance ?? null,
        annualRentPaid: employee.annualRentPaid ?? null,
        nhfEnabled: employee.nhfEnabled ?? true,
        nhisEnabled: employee.nhisEnabled ?? false,
        payFrequency:
          (employee.payFrequency as UpdateHrEmployeeInput['payFrequency']) ??
          null,
        salaryCurrency: employee.salaryCurrency ?? 'NGN',
        accountName: employee.accountName ?? undefined,
        bankName: employee.bankName ?? undefined,
        accountNumber: employee.accountNumber ?? undefined,
        sortCode: employee.sortCode ?? undefined,
      });
    }
  }, [employee, reset]);

  async function onSubmit(values: UpdateHrEmployeeInput) {
    setError(null);
    try {
      await updateEmployee.mutateAsync({
        id: params.id,
        input: normalizeEmployeeUpdateInput(values),
      });
      router.push(`/dashboard/hr/employees/${params.id}`);
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : 'Failed to update employee',
      );
    }
  }

  return (
    <HrAddonGate
      title={
        isLoading
          ? 'Edit employee'
          : employee
            ? `Edit ${employee.firstName} ${employee.lastName}`
            : 'Edit employee'
      }
      description="Update profile, professional, address, and tax information"
      action={
        employee ? (
          <Link href={`/dashboard/hr/employees/${employee.id}`}>
            <Button variant="outline" size="sm">
              View profile
            </Button>
          </Link>
        ) : undefined
      }
    >
      {isLoading ? (
        <p className="text-sm text-slate-500">Loading employee…</p>
      ) : employee ? (
        <Card>
          <CardBody>
            <div className="mb-4 flex items-center gap-2">
              <Badge tone="gray" className="capitalize">
                {employee.status.replace('_', ' ')}
              </Badge>
              {employee.isWorkspaceOwner ? (
                <Badge tone="brand">Super admin</Badge>
              ) : null}
            </div>

            <form className="space-y-6" onSubmit={handleSubmit(onSubmit)}>
              <EmployeeFormSections
                register={register}
                errors={errors}
                setValue={setValue}
                watch={watch}
                departmentOptions={departmentOptions}
                mode="edit"
              />

              <p className="text-xs text-slate-500">
                Employee records cannot be deleted. Use status to terminate or
                mark inactive.
              </p>

              {error ? <p className="text-sm text-red-600">{error}</p> : null}

              <div className="flex gap-2">
                <Button
                  type="submit"
                  disabled={isSubmitting || updateEmployee.isPending}
                >
                  Save changes
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    router.push(`/dashboard/hr/employees/${params.id}`)
                  }
                >
                  Cancel
                </Button>
              </div>
            </form>

            <div className="mt-6 border-t border-slate-200 pt-6 dark:border-slate-800">
              <EmployeeDocumentUpload employeeId={params.id} />
            </div>
          </CardBody>
        </Card>
      ) : (
        <p className="text-sm text-red-600">Employee not found</p>
      )}
    </HrAddonGate>
  );
}
