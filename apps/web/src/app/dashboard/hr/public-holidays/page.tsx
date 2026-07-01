'use client';

import {
  useCreateHrPublicHoliday,
  useDeleteHrPublicHoliday,
  useHrPublicHolidays,
  useUpdateHrPublicHoliday,
} from '@saas/hooks';
import { formatApiError } from '../../../../lib/format-api-error';
import {
  Button,
  Card,
  CardBody,
  Dialog,
  EmptyRow,
  Input,
  Label,
  Pagination,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
  formatDisplayDate,
} from '@saas/ui';
import { HrPublicHolidayDto } from '@saas/types';
import {
  CreateHrPublicHolidayInput,
  createHrPublicHolidaySchema,
  UpdateHrPublicHolidayInput,
  updateHrPublicHolidaySchema,
} from '@saas/validation';
import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarDays, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { HrAddonGate } from '../../../../components/hr/hr-addon-gate';

type HolidayModalMode = 'create' | 'edit';

function formatHolidayRange(holiday: HrPublicHolidayDto) {
  if (holiday.startDate === holiday.endDate) {
    return formatDisplayDate(holiday.startDate);
  }
  return `${formatDisplayDate(holiday.startDate)} – ${formatDisplayDate(holiday.endDate)}`;
}

export default function HrPublicHolidaysPage() {
  const currentYear = new Date().getFullYear();
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<HolidayModalMode>('create');
  const [selectedHoliday, setSelectedHoliday] =
    useState<HrPublicHolidayDto | null>(null);
  const limit = 20;

  const { data, isLoading } = useHrPublicHolidays({
    page,
    limit,
    year: currentYear,
  });
  const createHoliday = useCreateHrPublicHoliday();
  const updateHoliday = useUpdateHrPublicHoliday();
  const deleteHoliday = useDeleteHrPublicHoliday();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateHrPublicHolidayInput | UpdateHrPublicHolidayInput>({
    resolver: zodResolver(
      modalMode === 'create'
        ? createHrPublicHolidaySchema
        : updateHrPublicHolidaySchema,
    ),
  });

  function closeModal() {
    setModalOpen(false);
    setSelectedHoliday(null);
  }

  function openCreateModal() {
    setModalMode('create');
    setSelectedHoliday(null);
    reset({ name: '', startDate: '', endDate: '' });
    setError(null);
    setModalOpen(true);
  }

  function openEditModal(holiday: HrPublicHolidayDto) {
    setModalMode('edit');
    setSelectedHoliday(holiday);
    reset({
      name: holiday.name,
      startDate: holiday.startDate,
      endDate: holiday.endDate,
    });
    setError(null);
    setModalOpen(true);
  }

  async function onSubmit(
    values: CreateHrPublicHolidayInput | UpdateHrPublicHolidayInput,
  ) {
    setError(null);
    try {
      if (modalMode === 'create') {
        await createHoliday.mutateAsync(values as CreateHrPublicHolidayInput);
      } else if (selectedHoliday) {
        await updateHoliday.mutateAsync({
          id: selectedHoliday.id,
          input: values as UpdateHrPublicHolidayInput,
        });
      }
      closeModal();
    } catch (submitError) {
      setError(formatApiError(submitError, 'Failed to save public holiday'));
    }
  }

  return (
    <HrAddonGate
      title="Public holidays"
      description="Manage organization-wide public holidays for leave planning"
      action={
        <Button onClick={openCreateModal}>
          <Plus className="mr-2 h-4 w-4" />
          Add holiday
        </Button>
      }
    >
      <Card>
        <CardBody className="space-y-4">
          <div className="flex items-center gap-3 rounded-xl border border-brand-100 bg-brand-50/60 px-4 py-3 dark:border-brand-500/20 dark:bg-brand-950/30">
            <CalendarDays className="h-5 w-5 text-brand-600" />
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Public holidays for {currentYear}. Leave requests count only
              working days — weekends and these holidays are excluded.
            </p>
          </div>

          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Name</Th>
                <Th>Date range</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={4} message="Loading public holidays…" />
              ) : (data?.data ?? []).length === 0 ? (
                <EmptyRow
                  colSpan={4}
                  message="No public holidays for this year"
                />
              ) : (
                (data?.data ?? []).map((holiday, index) => (
                  <tr key={holiday.id}>
                    <SerialTd index={index} page={page} />
                    <Td className="font-medium">{holiday.name}</Td>
                    <Td>{formatHolidayRange(holiday)}</Td>
                    <Td>
                      <div className="flex justify-end gap-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditModal(holiday)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-rose-600 hover:text-rose-700"
                          onClick={() => deleteHoliday.mutate(holiday.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>

          <Pagination
            page={page}
            totalPages={data?.meta.totalPages ?? 1}
            total={data?.meta.total}
            pageSize={limit}
            onPageChange={setPage}
          />
        </CardBody>
      </Card>

      <Dialog
        open={modalOpen}
        onClose={closeModal}
        title={
          modalMode === 'create' ? 'Add public holiday' : 'Edit public holiday'
        }
        description="Set the holiday name and date range. Use the same date for a single-day holiday."
        size="md"
      >
        <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
          <div>
            <Label htmlFor="name">Holiday name</Label>
            <Input
              id="name"
              placeholder="e.g. New Year's Day"
              {...register('name')}
            />
            {errors.name ? (
              <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
            ) : null}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="startDate">Start date</Label>
              <Input
                id="startDate"
                type="date"
                placeholder="YYYY-MM-DD"
                {...register('startDate')}
              />
              {errors.startDate ? (
                <p className="mt-1 text-sm text-red-600">
                  {errors.startDate.message}
                </p>
              ) : null}
            </div>
            <div>
              <Label htmlFor="endDate">End date</Label>
              <Input
                id="endDate"
                type="date"
                placeholder="YYYY-MM-DD"
                {...register('endDate')}
              />
              {errors.endDate ? (
                <p className="mt-1 text-sm text-red-600">
                  {errors.endDate.message}
                </p>
              ) : null}
            </div>
          </div>
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={
                isSubmitting ||
                createHoliday.isPending ||
                updateHoliday.isPending
              }
            >
              {modalMode === 'create' ? 'Add holiday' : 'Save changes'}
            </Button>
          </div>
        </form>
      </Dialog>
    </HrAddonGate>
  );
}
