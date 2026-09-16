'use client';

import { useCreateHrEmployee, useHrDepartmentsAll } from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { Button, Card, CardBody, showAlert } from '@saas/ui';
import {
  CreateHrEmployeeInput,
  createHrEmployeeSchema,
} from '@saas/validation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  EmployeeFormSections,
  normalizeEmployeeFormInput,
} from '../../../../../components/hr/employee-form-sections';
import { EmployeeDocumentUpload } from '../../../../../components/hr/employee-document-upload';
import { HrAddonGate } from '../../../../../components/hr/hr-addon-gate';

export default function NewHrEmployeePage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [createdEmployeeId, setCreatedEmployeeId] = useState<string | null>(
    null,
  );
  const createEmployee = useCreateHrEmployee();
  const { data: departments } = useHrDepartmentsAll();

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
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreateHrEmployeeInput>({
    resolver: zodResolver(createHrEmployeeSchema),
    defaultValues: {
      status: 'active',
      salaryCurrency: 'NGN',
      nhfEnabled: true,
      nhisEnabled: false,
      sendInviteEmail: true,
    },
  });

  async function onSubmit(values: CreateHrEmployeeInput) {
    setError(null);
    try {
      const payload = normalizeEmployeeFormInput(values);
      const employee = await createEmployee.mutateAsync(payload);
      setCreatedEmployeeId(employee.id);
      if (payload.sendInviteEmail !== false && payload.email) {
        showAlert({
          type: 'success',
          title: 'Employee created',
          message: `Login details were emailed to ${payload.email}.`,
        });
      } else {
        showAlert({
          type: 'success',
          title: 'Employee created',
          message: 'Profile saved successfully.',
        });
      }
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : 'Failed to create employee',
      );
    }
  }

  return (
    <HrAddonGate
      title="Add employee"
      description="Create a new employee record with profile, address, and tax details"
    >
      <Card>
        <CardBody>
          <form className="space-y-6" onSubmit={handleSubmit(onSubmit)}>
            <EmployeeFormSections
              register={register}
              errors={errors}
              setValue={setValue}
              watch={watch}
              departmentOptions={departmentOptions}
              mode="create"
            />

            {error ? <p className="text-sm text-red-600">{error}</p> : null}

            <div className="flex gap-2">
              <Button
                type="submit"
                disabled={
                  isSubmitting ||
                  createEmployee.isPending ||
                  Boolean(createdEmployeeId)
                }
              >
                Create employee
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push('/dashboard/hr/employees')}
              >
                Cancel
              </Button>
            </div>
          </form>

          {createdEmployeeId ? (
            <div className="mt-6 space-y-4 border-t border-slate-200 pt-6 dark:border-slate-800">
              <p className="text-sm text-emerald-700">
                Employee created
                {watch('sendInviteEmail') !== false && watch('email')
                  ? `. Login details were sent to ${watch('email')}.`
                  : '.'}{' '}
                You can upload a profile photo and documents below, then open
                the profile.
              </p>
              <EmployeeDocumentUpload employeeId={createdEmployeeId} />
              <Button
                type="button"
                onClick={() =>
                  router.push(`/dashboard/hr/employees/${createdEmployeeId}`)
                }
              >
                View profile
              </Button>
            </div>
          ) : null}
        </CardBody>
      </Card>
    </HrAddonGate>
  );
}
