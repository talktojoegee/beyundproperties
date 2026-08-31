'use client';

import {
  useCreateLeaveType,
  useLeaveTypes,
  useUpdateLeaveType,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import {
  LEAVE_ACCRUAL_FREQUENCIES,
  LEAVE_GENDER_APPLICABILITY,
} from '@saas/constants';
import {
  Badge,
  Button,
  Card,
  CardBody,
  Dialog,
  EmptyRow,
  Input,
  Label,
  SearchableSelect,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
} from '@saas/ui';
import { HrLeaveTypeDto } from '@saas/types';
import {
  CreateLeaveTypeInput,
  UpdateLeaveTypeInput,
  createLeaveTypeSchema,
  updateLeaveTypeSchema,
} from '@saas/validation';
import { zodResolver } from '@hookform/resolvers/zod';
import { Pencil, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { LeaveAddonGate } from '../../../../components/leave/leave-addon-gate';

type LeaveTypeModalMode = 'create' | 'edit';

function genderLabel(value: HrLeaveTypeDto['genderApplicability']) {
  return (
    LEAVE_GENDER_APPLICABILITY.find((item) => item.value === value)?.label ??
    value
  );
}

function accrualSummary(leaveType: HrLeaveTypeDto) {
  if (!leaveType.isAccruable) {
    return 'Granted upfront';
  }
  const frequency =
    LEAVE_ACCRUAL_FREQUENCIES.find(
      (item) => item.value === leaveType.accrualFrequency,
    )?.label ?? leaveType.accrualFrequency;
  return `${leaveType.accrualDays ?? 0} day(s) ${frequency?.toLowerCase()}`;
}

export default function LeaveTypesPage() {
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<LeaveTypeModalMode>('create');
  const [selectedType, setSelectedType] = useState<HrLeaveTypeDto | null>(null);

  const { data: leaveTypes, isLoading } = useLeaveTypes(true, true);
  const createLeaveType = useCreateLeaveType();
  const updateLeaveType = useUpdateLeaveType();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreateLeaveTypeInput | UpdateLeaveTypeInput>({
    resolver: zodResolver(
      modalMode === 'create' ? createLeaveTypeSchema : updateLeaveTypeSchema,
    ),
    defaultValues: {
      isPaid: true,
      isActive: true,
      isAccruable: false,
      genderApplicability: 'both',
      accrualFrequency: null,
      accrualDays: null,
    },
  });

  const isAccruable = watch('isAccruable') ?? false;
  const genderApplicability = watch('genderApplicability') ?? 'both';
  const accrualFrequency = watch('accrualFrequency') ?? '';

  const genderOptions = useMemo(
    () =>
      LEAVE_GENDER_APPLICABILITY.map((item) => ({
        value: item.value,
        label: item.label,
      })),
    [],
  );

  const accrualFrequencyOptions = useMemo(
    () =>
      LEAVE_ACCRUAL_FREQUENCIES.map((item) => ({
        value: item.value,
        label: item.label,
      })),
    [],
  );

  function openCreateModal() {
    setModalMode('create');
    setSelectedType(null);
    reset({
      name: '',
      defaultDays: 0,
      isPaid: true,
      isActive: true,
      isAccruable: false,
      genderApplicability: 'both',
      accrualFrequency: null,
      accrualDays: null,
    });
    setError(null);
    setModalOpen(true);
  }

  function openEditModal(leaveType: HrLeaveTypeDto) {
    setModalMode('edit');
    setSelectedType(leaveType);
    reset({
      name: leaveType.name,
      defaultDays: leaveType.defaultDays,
      isPaid: leaveType.isPaid,
      isActive: leaveType.isActive,
      isAccruable: leaveType.isAccruable,
      genderApplicability: leaveType.genderApplicability,
      accrualFrequency: leaveType.accrualFrequency,
      accrualDays: leaveType.accrualDays,
    });
    setError(null);
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setSelectedType(null);
  }

  async function onSubmit(values: CreateLeaveTypeInput | UpdateLeaveTypeInput) {
    setError(null);
    const payload = {
      ...values,
      accrualFrequency: values.isAccruable ? values.accrualFrequency : null,
      accrualDays: values.isAccruable ? values.accrualDays : null,
    };

    try {
      if (modalMode === 'create') {
        await createLeaveType.mutateAsync(payload as CreateLeaveTypeInput);
      } else if (selectedType) {
        await updateLeaveType.mutateAsync({
          id: selectedType.id,
          input: payload as UpdateLeaveTypeInput,
        });
      }
      closeModal();
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : 'Failed to save leave type',
      );
    }
  }

  return (
    <LeaveAddonGate
      title="Leave types"
      description="Configure leave policies, accrual rules, and gender eligibility"
      action={
        <Button onClick={openCreateModal}>
          <Plus className="mr-2 h-4 w-4" />
          Add leave type
        </Button>
      }
    >
      <Card>
        <CardBody>
          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Name</Th>
                <Th>Annual cap</Th>
                <Th>Accrual</Th>
                <Th>Applies to</Th>
                <Th>Paid</Th>
                <Th>Status</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={8} message="Loading leave types…" />
              ) : (leaveTypes ?? []).length === 0 ? (
                <EmptyRow colSpan={8} message="No leave types configured yet" />
              ) : (
                (leaveTypes ?? []).map((leaveType, index) => (
                  <tr key={leaveType.id}>
                    <SerialTd index={index} page={1} />
                    <Td className="font-medium">{leaveType.name}</Td>
                    <Td className="tabular-nums">{leaveType.defaultDays}</Td>
                    <Td className="text-sm text-slate-600 dark:text-slate-300">
                      {accrualSummary(leaveType)}
                    </Td>
                    <Td className="text-sm text-slate-600 dark:text-slate-300">
                      {genderLabel(leaveType.genderApplicability)}
                    </Td>
                    <Td>{leaveType.isPaid ? 'Yes' : 'No'}</Td>
                    <Td>
                      <Badge tone={leaveType.isActive ? 'green' : 'gray'}>
                        {leaveType.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </Td>
                    <Td>
                      <div className="flex justify-end">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditModal(leaveType)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                      </div>
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </CardBody>
      </Card>

      <Dialog
        open={modalOpen}
        onClose={closeModal}
        title={modalMode === 'create' ? 'Add leave type' : 'Edit leave type'}
        description="Define entitlement, accrual behaviour, and who can use this leave type"
        size="md"
      >
        <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
          <div>
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              placeholder="e.g. Annual leave"
              {...register('name')}
            />
            {errors.name ? (
              <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
            ) : null}
          </div>

          <div>
            <Label htmlFor="defaultDays">Annual entitlement (days)</Label>
            <Input
              id="defaultDays"
              type="number"
              min={0}
              step={0.5}
              placeholder="e.g. 21"
              {...register('defaultDays', { valueAsNumber: true })}
            />
            <p className="mt-1 text-xs text-slate-500">
              Maximum days per calendar year. Mid-year hires receive a pro-rated
              grant for non-accruable types.
            </p>
            {errors.defaultDays ? (
              <p className="mt-1 text-sm text-red-600">
                {errors.defaultDays.message}
              </p>
            ) : null}
          </div>

          <SearchableSelect
            value={genderApplicability}
            onChange={(value) =>
              setValue(
                'genderApplicability',
                value as CreateLeaveTypeInput['genderApplicability'],
                { shouldValidate: true },
              )
            }
            options={genderOptions}
            name="genderApplicability"
            label="Applies to"
            placeholder="Select employee group"
          />
          {errors.genderApplicability ? (
            <p className="text-sm text-red-600">
              {errors.genderApplicability.message}
            </p>
          ) : null}

          <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
            <input type="checkbox" {...register('isAccruable')} />
            Accruable leave (balance builds over time)
          </label>

          {isAccruable ? (
            <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/40 sm:grid-cols-2">
              <div>
                <SearchableSelect
                  value={accrualFrequency}
                  onChange={(value) =>
                    setValue(
                      'accrualFrequency',
                      value as CreateLeaveTypeInput['accrualFrequency'],
                      { shouldValidate: true },
                    )
                  }
                  options={accrualFrequencyOptions}
                  name="accrualFrequency"
                  label="Accrual frequency"
                  placeholder="How often leave accrues"
                />
                {errors.accrualFrequency ? (
                  <p className="mt-1 text-sm text-red-600">
                    {errors.accrualFrequency.message}
                  </p>
                ) : null}
              </div>
              <div>
                <Label htmlFor="accrualDays">Days per accrual period</Label>
                <Input
                  id="accrualDays"
                  type="number"
                  min={0.01}
                  step={0.25}
                  placeholder="e.g. 1.75"
                  {...register('accrualDays', { valueAsNumber: true })}
                />
                {errors.accrualDays ? (
                  <p className="mt-1 text-sm text-red-600">
                    {errors.accrualDays.message}
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}

          <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
            <input type="checkbox" {...register('isPaid')} />
            Paid leave
          </label>

          {modalMode === 'edit' ? (
            <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
              <input type="checkbox" {...register('isActive')} />
              Active
            </label>
          ) : null}

          {error ? <p className="text-sm text-red-600">{error}</p> : null}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={
                isSubmitting ||
                createLeaveType.isPending ||
                updateLeaveType.isPending
              }
            >
              {modalMode === 'create' ? 'Add leave type' : 'Save changes'}
            </Button>
          </div>
        </form>
      </Dialog>
    </LeaveAddonGate>
  );
}
