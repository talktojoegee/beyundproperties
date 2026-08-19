'use client';

import {
  useCreateCalendarEntry,
  useDeleteCalendarEntry,
  useUpdateCalendarEntry,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import type { CalendarEntryDto } from '@saas/types';
import {
  CALENDAR_ENTRY_CATEGORIES,
  CALENDAR_ENTRY_TYPES,
  CALENDAR_EMAIL_REMINDER_OPTIONS,
  type CalendarEntryCategory,
} from '@saas/constants';
import {
  Button,
  Checkbox,
  Dialog,
  Input,
  Label,
  SearchableSelect,
  Textarea,
} from '@saas/ui';
import { calendarEntryFormSchema } from '@saas/validation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  defaultEventTimes,
  fromDatetimeLocalEndValue,
  fromDatetimeLocalValue,
  toDatetimeLocalValue,
} from '../../lib/calendar-utils';
import { CalendarExportActions } from './calendar-export-actions';

type FormValues = {
  title: string;
  description?: string;
  type: 'event' | 'reminder';
  category: CalendarEntryCategory;
  startAt: string;
  endAt: string;
  allDay: boolean;
  location?: string;
  reminderMinutesBefore?: number | null;
};

export function CalendarEntryDialog({
  open,
  onClose,
  entry,
  defaultDate,
}: {
  open: boolean;
  onClose: () => void;
  entry?: CalendarEntryDto | null;
  defaultDate?: Date | null;
}) {
  const createEntry = useCreateCalendarEntry();
  const updateEntry = useUpdateCalendarEntry();
  const deleteEntry = useDeleteCalendarEntry();
  const [error, setError] = useState<string | null>(null);

  const defaults = defaultEventTimes(defaultDate ?? new Date());

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(calendarEntryFormSchema),
    defaultValues: {
      title: '',
      description: '',
      type: 'event',
      category: 'work',
      startAt: toDatetimeLocalValue(defaults.startAt),
      endAt: toDatetimeLocalValue(defaults.endAt),
      allDay: false,
      location: '',
      reminderMinutesBefore: null,
    },
  });

  const allDay = watch('allDay');
  const title = watch('title');
  const description = watch('description');
  const location = watch('location');
  const startAt = watch('startAt');
  const endAt = watch('endAt');

  const exportEvent = {
    title: title ?? '',
    description: description?.trim() || undefined,
    location: location?.trim() || undefined,
    startAt: startAt ? fromDatetimeLocalValue(startAt, allDay) : '',
    endAt: endAt ? fromDatetimeLocalEndValue(endAt, allDay) : '',
    allDay,
  };

  useEffect(() => {
    if (!open) {
      return;
    }

    if (entry) {
      reset({
        title: entry.title,
        description: entry.description ?? '',
        type: entry.type,
        category: entry.category,
        startAt: toDatetimeLocalValue(entry.startAt),
        endAt: toDatetimeLocalValue(entry.endAt),
        allDay: entry.allDay,
        location: entry.location ?? '',
        reminderMinutesBefore: entry.reminderMinutesBefore,
      });
      return;
    }

    const seed = defaultEventTimes(defaultDate ?? new Date());
    reset({
      title: '',
      description: '',
      type: 'event',
      category: 'work',
      startAt: toDatetimeLocalValue(seed.startAt),
      endAt: toDatetimeLocalValue(seed.endAt),
      allDay: false,
      location: '',
      reminderMinutesBefore: null,
    });
  }, [open, entry, defaultDate, reset]);

  async function onSubmit(values: FormValues) {
    setError(null);
    const payload = {
      ...values,
      startAt: fromDatetimeLocalValue(values.startAt, values.allDay),
      endAt: fromDatetimeLocalEndValue(values.endAt, values.allDay),
      description: values.description?.trim() || undefined,
      location: values.location?.trim() || undefined,
      reminderMinutesBefore:
        values.reminderMinutesBefore != null ? values.reminderMinutesBefore : null,
    };

    try {
      if (entry) {
        await updateEntry.mutateAsync({ id: entry.id, input: payload });
      } else {
        await createEntry.mutateAsync(payload);
      }
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save entry.');
    }
  }

  async function onDelete() {
    if (!entry || !window.confirm(`Delete "${entry.title}"?`)) {
      return;
    }

    setError(null);
    try {
      await deleteEntry.mutateAsync(entry.id);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete entry.');
    }
  }

  const busy =
    isSubmitting ||
    createEntry.isPending ||
    updateEntry.isPending ||
    deleteEntry.isPending;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={entry ? 'Edit calendar entry' : 'New event or reminder'}
      description="Create events and reminders that appear on your team calendar."
      size="lg"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="Title"
          placeholder="Team meeting, property viewing, reminder…"
          error={errors.title?.message}
          disabled={busy}
          {...register('title')}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <SearchableSelect
            label="Type"
            options={CALENDAR_ENTRY_TYPES.map((item) => ({
              value: item.value,
              label: item.label,
            }))}
            value={watch('type')}
            onChange={(value) =>
              setValue('type', value as FormValues['type'], {
                shouldValidate: true,
              })
            }
            disabled={busy}
          />
          <SearchableSelect
            label="Category"
            options={CALENDAR_ENTRY_CATEGORIES.map((item) => ({
              value: item.value,
              label: item.label,
            }))}
            value={watch('category')}
            onChange={(value) =>
              setValue('category', value as FormValues['category'], {
                shouldValidate: true,
              })
            }
            disabled={busy}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Starts"
            type={allDay ? 'date' : 'datetime-local'}
            error={errors.startAt?.message}
            disabled={busy}
            {...register('startAt')}
          />
          <Input
            label="Ends"
            type={allDay ? 'date' : 'datetime-local'}
            error={errors.endAt?.message}
            disabled={busy}
            {...register('endAt')}
          />
        </div>

        <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
          <Checkbox
            checked={allDay}
            onChange={(event) => setValue('allDay', event.target.checked)}
            disabled={busy}
          />
          All-day
        </label>

        <SearchableSelect
          label="Email reminder"
          options={CALENDAR_EMAIL_REMINDER_OPTIONS.map((item) => ({
            value: item.value,
            label: item.label,
          }))}
          value={
            watch('reminderMinutesBefore') == null
              ? ''
              : String(watch('reminderMinutesBefore'))
          }
          onChange={(value) =>
            setValue(
              'reminderMinutesBefore',
              value === '' ? null : Number(value),
              { shouldValidate: true },
            )
          }
          disabled={busy}
        />

        <p className="text-xs text-slate-500 dark:text-slate-400">
          When set, an email is sent to your account address before the event starts.
        </p>

        <Input
          label="Location"
          placeholder="Optional location or property"
          disabled={busy}
          {...register('location')}
        />

        <div>
          <Label htmlFor="calendar-description">Description</Label>
          <Textarea
            id="calendar-description"
            rows={3}
            placeholder="Notes, agenda, or reminder details"
            disabled={busy}
            {...register('description')}
          />
        </div>

        <CalendarExportActions event={exportEvent} disabled={busy} />

        {error ? (
          <p className="text-sm text-rose-600">{error}</p>
        ) : null}

        <div className="flex flex-wrap justify-between gap-2 pt-2">
          {entry ? (
            <Button
              type="button"
              variant="outline"
              tone="danger"
              disabled={busy}
              onClick={() => void onDelete()}
            >
              Delete
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button type="button" variant="outline" disabled={busy} onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={busy}>
              {entry ? 'Save changes' : 'Create'}
            </Button>
          </div>
        </div>
      </form>
    </Dialog>
  );
}
