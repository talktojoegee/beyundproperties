'use client';

import {
  useCreatePropertyAgent,
  useHrEmployees,
  usePropertyAgent,
  useUpdatePropertyAgent,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import {
  Button,
  Card,
  CardBody,
  Input,
  SearchableSelect,
} from '@saas/ui';
import {
  PropertyAgentFormInput,
  propertyAgentFormSchema,
  propertyAgentFormToCreateInput,
  splitAgentFullName,
  UpdatePropertyAgentInput,
} from '@saas/validation';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';

type AgentFormViewProps = {
  mode: 'create' | 'edit';
  agentId?: string;
};

export function AgentFormView({ mode, agentId }: AgentFormViewProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const createAgent = useCreatePropertyAgent();
  const updateAgent = useUpdatePropertyAgent();
  const { data: existingAgent, isLoading: loadingAgent } = usePropertyAgent(
    mode === 'edit' ? (agentId ?? null) : null,
    mode === 'edit',
  );
  const { data: employeesData } = useHrEmployees({ page: 1, limit: 100 });

  const employeeOptions = useMemo(
    () =>
      (employeesData?.data ?? []).map((employee) => ({
        value: employee.id,
        label: `${employee.firstName} ${employee.lastName}`.trim(),
      })),
    [employeesData],
  );

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PropertyAgentFormInput>({
    resolver: zodResolver(propertyAgentFormSchema),
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      commissionRate: 5,
      specialization: '',
      licenseNumber: '',
      agentType: 'independent',
      employeeId: undefined,
      status: 'active',
    },
  });

  const agentType = watch('agentType');

  useEffect(() => {
    if (!existingAgent || mode !== 'edit') return;
    reset({
      fullName: existingAgent.fullName,
      email: existingAgent.email ?? '',
      phone: existingAgent.phone ?? '',
      commissionRate:
        existingAgent.commissionCalcMethod === 'rate'
          ? Number(existingAgent.commissionValue)
          : 5,
      specialization: existingAgent.jobTitle ?? '',
      licenseNumber: existingAgent.agentCode ?? '',
      agentType: existingAgent.employeeId ? 'staff' : 'independent',
      employeeId: existingAgent.employeeId ?? undefined,
      status: existingAgent.status as PropertyAgentFormInput['status'],
    });
  }, [existingAgent, mode, reset]);

  async function onSubmit(values: PropertyAgentFormInput) {
    setError(null);
    try {
      const payload = propertyAgentFormToCreateInput(values);
      if (mode === 'create') {
        const agent = await createAgent.mutateAsync(payload);
        router.push(`/dashboard/agents/field/${agent.id}`);
        return;
      }

      const updatePayload: UpdatePropertyAgentInput = {
        ...payload,
        status: values.status,
      };
      await updateAgent.mutateAsync({
        id: agentId!,
        input: updatePayload,
      });
      router.push(`/dashboard/agents/field/${agentId}`);
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : mode === 'create'
            ? 'Failed to create agent'
            : 'Failed to update agent',
      );
    }
  }

  if (mode === 'edit' && loadingAgent) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-10 w-64 rounded bg-slate-100 dark:bg-slate-800" />
        <div className="h-96 rounded-2xl bg-slate-100 dark:bg-slate-800" />
      </div>
    );
  }

  const title = mode === 'create' ? 'Create New Agent' : 'Edit Agent';
  const breadcrumbLabel =
    mode === 'create'
      ? 'Create'
      : existingAgent?.fullName ?? splitAgentFullName(watch('fullName')).firstName;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          {title}
        </h1>
        <div className="flex items-center gap-4">
          <Link href="/dashboard/agents/field">
            <Button variant="primary" type="button">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Agents
            </Button>
          </Link>
          <p className="text-sm text-slate-500">
            Agents <span className="mx-1">»</span> {breadcrumbLabel}
          </p>
        </div>
      </div>

      <Card>
        <CardBody>
          <form className="mx-auto max-w-2xl space-y-5" onSubmit={handleSubmit(onSubmit)}>
            <Input
              label="Name *"
              placeholder="Full name of the agent"
              error={errors.fullName?.message}
              {...register('fullName')}
            />
            <Input
              label="Email *"
              type="email"
              placeholder="agent@example.com"
              error={errors.email?.message}
              {...register('email')}
            />
            <Input
              label="Phone *"
              placeholder="08012345678"
              error={errors.phone?.message}
              {...register('phone')}
            />
            <Input
              label="Commission Rate (%) *"
              type="number"
              min={0}
              max={100}
              step="0.01"
              error={errors.commissionRate?.message}
              {...register('commissionRate', { valueAsNumber: true })}
            />
            <Input
              label="Specialization"
              placeholder="e.g. Commercial Real Estate, Residential, etc."
              error={errors.specialization?.message}
              {...register('specialization')}
            />
            {mode === 'edit' ? (
              <Input
                label="License Number"
                placeholder="e.g. PL-2023-005"
                error={errors.licenseNumber?.message}
                {...register('licenseNumber')}
              />
            ) : null}

            <fieldset className="space-y-3">
              <legend className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Agent type
              </legend>
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                <input
                  type="radio"
                  value="staff"
                  className="mt-1"
                  {...register('agentType')}
                />
                <span>
                  <span className="block font-medium text-slate-900 dark:text-slate-100">
                    Link to Staff Member
                  </span>
                  <span className="text-sm text-slate-500">
                    Agent is an employee of the company
                  </span>
                </span>
              </label>
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                <input
                  type="radio"
                  value="independent"
                  className="mt-1"
                  {...register('agentType')}
                />
                <span>
                  <span className="block font-medium text-slate-900 dark:text-slate-100">
                    Independent Agent
                  </span>
                  <span className="text-sm text-slate-500">
                    Agent is not a company employee
                  </span>
                </span>
              </label>
            </fieldset>

            {agentType === 'staff' ? (
              <div className="space-y-1">
                <SearchableSelect
                  label="Staff member *"
                  value={watch('employeeId') ?? ''}
                  onChange={(value) =>
                    setValue('employeeId', value || undefined, {
                      shouldValidate: true,
                    })
                  }
                  options={[
                    { value: '', label: 'Select employee' },
                    ...employeeOptions,
                  ]}
                />
                {errors.employeeId ? (
                  <p className="text-xs text-rose-600">
                    {errors.employeeId.message}
                  </p>
                ) : null}
              </div>
            ) : null}

            {error ? (
              <p className="text-sm text-rose-600" role="alert">
                {error}
              </p>
            ) : null}

            <div className="flex flex-wrap gap-3 pt-2">
              <Button
                type="submit"
                loading={isSubmitting || createAgent.isPending || updateAgent.isPending}
              >
                {mode === 'create' ? 'Create Agent' : 'Save Changes'}
              </Button>
              <Link href="/dashboard/agents/field">
                <Button type="button" variant="secondary">
                  Cancel
                </Button>
              </Link>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
