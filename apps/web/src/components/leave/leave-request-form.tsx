'use client';

import {
  useCreateLeaveApplication,
  useHrPublicHolidays,
  useLeaveTypes,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import {
  countWorkingDays,
  expandHolidayRangesToIsoDates,
} from '../../lib/leave-working-days';
import {
  CreateLeaveApplicationInput,
  createLeaveApplicationSchema,
} from '@saas/validation';
import {
  Button,
  DatePicker,
  Label,
  SearchableSelect,
  Textarea,
} from '@saas/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarDays } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

function toIsoDateLocal(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseIsoDateUtc(iso: string) {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

const leaveRequestFormSchema = createLeaveApplicationSchema.superRefine(
  (data, ctx) => {
    const today = toIsoDateLocal(new Date());

    if (data.startDate < today) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Start date cannot be in the past',
        path: ['startDate'],
      });
    }

    if (data.endDate < data.startDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'End date cannot be before start date',
        path: ['endDate'],
      });
    }
  },
);

export function LeaveRequestForm({ onSuccess }: { onSuccess?: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const createApplication = useCreateLeaveApplication();
  const { data: leaveTypes } = useLeaveTypes();
  const { data: holidaysData } = useHrPublicHolidays({ page: 1, limit: 100 });

  const today = useMemo(() => toIsoDateLocal(new Date()), []);

  const leaveTypeOptions = useMemo(
    () =>
      (leaveTypes ?? []).map((type) => ({
        value: type.name,
        label: type.name,
      })),
    [leaveTypes],
  );

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateLeaveApplicationInput>({
    resolver: zodResolver(leaveRequestFormSchema),
  });

  const startDate = watch('startDate') ?? '';
  const endDate = watch('endDate') ?? '';

  const workingDays = useMemo(() => {
    if (!startDate || !endDate || endDate < startDate) {
      return null;
    }

    const holidayDates = expandHolidayRangesToIsoDates(
      (holidaysData?.data ?? []).map((holiday) => ({
        startDate: parseIsoDateUtc(holiday.startDate),
        endDate: parseIsoDateUtc(holiday.endDate),
      })),
    );

    return countWorkingDays(
      parseIsoDateUtc(startDate),
      parseIsoDateUtc(endDate),
      holidayDates,
    );
  }, [endDate, holidaysData?.data, startDate]);

  function handleStartDateChange(value: string) {
    setValue('startDate', value, { shouldValidate: true });

    if (endDate && value && endDate < value) {
      setValue('endDate', '', { shouldValidate: true });
    }
  }

  function handleEndDateChange(value: string) {
    setValue('endDate', value, { shouldValidate: true });
  }

  async function onSubmit(values: CreateLeaveApplicationInput) {
    setError(null);
    try {
      await createApplication.mutateAsync(values);
      reset();
      onSuccess?.();
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : 'Failed to submit leave request',
      );
    }
  }

  const canSubmit =
    workingDays !== null &&
    workingDays > 0 &&
    !isSubmitting &&
    !createApplication.isPending;

  return (
    <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
      <div>
        <Label>Leave type</Label>
        <SearchableSelect
          value={watch('leaveType') ?? ''}
          onChange={(value) =>
            setValue('leaveType', value, { shouldValidate: true })
          }
          options={leaveTypeOptions}
          name="leaveType"
          label="Leave type"
          placeholder="Select leave type"
        />
        {errors.leaveType ? (
          <p className="mt-1 text-sm text-red-600">
            {errors.leaveType.message}
          </p>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="startDate">Start date</Label>
          <DatePicker
            id="startDate"
            value={startDate}
            onChange={handleStartDateChange}
            min={today}
            placeholder="Select start date"
          />
          {errors.startDate ? (
            <p className="mt-1 text-sm text-red-600">
              {errors.startDate.message}
            </p>
          ) : null}
        </div>
        <div>
          <Label htmlFor="endDate">End date</Label>
          <DatePicker
            id="endDate"
            value={endDate}
            onChange={handleEndDateChange}
            min={startDate || today}
            disabled={!startDate}
            placeholder={
              startDate ? 'Select end date' : 'Select start date first'
            }
          />
          {errors.endDate ? (
            <p className="mt-1 text-sm text-red-600">
              {errors.endDate.message}
            </p>
          ) : null}
        </div>
      </div>

      {workingDays !== null ? (
        <div
          className={
            workingDays > 0
              ? 'flex items-start gap-3 rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 dark:border-brand-800/40 dark:bg-brand-950/30'
              : 'flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 dark:border-amber-800/40 dark:bg-amber-950/30'
          }
        >
          <CalendarDays
            className={
              workingDays > 0
                ? 'mt-0.5 h-5 w-5 shrink-0 text-brand-600'
                : 'mt-0.5 h-5 w-5 shrink-0 text-amber-600'
            }
          />
          <div>
            <p
              className={
                workingDays > 0
                  ? 'text-sm font-semibold text-brand-900 dark:text-brand-100'
                  : 'text-sm font-semibold text-amber-900 dark:text-amber-100'
              }
            >
              {workingDays === 1
                ? '1 working day'
                : `${workingDays} working days`}
            </p>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              {workingDays > 0
                ? 'Weekends and public holidays are excluded from your leave total.'
                : 'This range has no working days. Choose different dates.'}
            </p>
          </div>
        </div>
      ) : (
        <p className="text-xs text-slate-500">
          Select start and end dates to see your working day total. Weekends and
          public holidays are excluded automatically.
        </p>
      )}

      <div>
        <Label htmlFor="reason">Reason (optional)</Label>
        <Textarea
          id="reason"
          rows={3}
          placeholder="Brief reason for your leave request"
          {...register('reason')}
        />
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <Button type="submit" disabled={!canSubmit}>
        Submit request
      </Button>
    </form>
  );
}
