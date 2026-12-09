'use client';

import { ApiError } from '@saas/api-client';
import { ADDON_SLUGS } from '@saas/constants';
import {
  useAddonAccess,
  useCreatePropertyEstate,
  usePropertyEstatesAll,
} from '@saas/hooks';
import {
  Button,
  Dialog,
  Input,
  Label,
  SearchableSelect,
  Textarea,
} from '@saas/ui';
import {
  CreatePropertyEstateInput,
  CreatePropertyInput,
  createPropertyEstateSchema,
} from '@saas/validation';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import {
  Control,
  Controller,
  FieldErrors,
  useForm,
  UseFormSetValue,
} from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';

function EstateCreateDialog({
  open,
  onClose,
  pending,
  onCreate,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  pending: boolean;
  onCreate: (values: CreatePropertyEstateInput) => Promise<{ id: string }>;
  onCreated: (id: string) => void | Promise<void>;
}) {
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreatePropertyEstateInput>({
    resolver: zodResolver(createPropertyEstateSchema),
    defaultValues: { country: 'NG', isActive: true },
  });

  const busy = isSubmitting || pending;

  function handleClose() {
    reset({ country: 'NG', isActive: true, name: '', description: '' });
    setError(null);
    onClose();
  }

  async function onSubmit(values: CreatePropertyEstateInput) {
    setError(null);
    try {
      const created = await onCreate(values);
      await onCreated(created.id);
      handleClose();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Failed to create estate.',
      );
    }
  }

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title="Add estate / community"
      description="Group this property under an estate or development"
      size="md"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          void handleSubmit(onSubmit)(event);
        }}
        className="space-y-4"
      >
        <Input
          label="Estate name"
          disabled={busy}
          error={errors.name?.message}
          {...register('name')}
        />
        <div>
          <Label htmlFor="estate-description">Description</Label>
          <Textarea
            id="estate-description"
            rows={3}
            disabled={busy}
            {...register('description')}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="City"
            disabled={busy}
            error={errors.city?.message}
            {...register('city')}
          />
          <Input
            label="State / region"
            disabled={busy}
            error={errors.state?.message}
            {...register('state')}
          />
        </div>
        <Input
          label="Country code"
          disabled={busy}
          maxLength={2}
          error={errors.country?.message}
          {...register('country')}
        />
        {error ? (
          <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </div>
        ) : null}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" loading={busy}>
            Add estate
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

export function PropertyEstateField({
  control,
  errors,
  busy,
  setValue,
}: {
  control: Control<CreatePropertyInput>;
  errors: FieldErrors<CreatePropertyInput>;
  busy?: boolean;
  setValue: UseFormSetValue<CreatePropertyInput>;
}) {
  const queryClient = useQueryClient();
  const { hasAccess: hasEstatesAddon, isLoading: estatesAccessLoading } =
    useAddonAccess(ADDON_SLUGS.ESTATES);
  const {
    data: estates,
    isLoading: estatesLoading,
    isError: estatesError,
    error: estatesLoadError,
    refetch: refetchEstates,
  } = usePropertyEstatesAll(hasEstatesAddon);
  const createEstate = useCreatePropertyEstate();
  const [dialogOpen, setDialogOpen] = useState(false);

  if (!estatesAccessLoading && !hasEstatesAddon) {
    return null;
  }

  const estateSelectOptions = [
    {
      value: '',
      label: 'No estate / community',
      description: 'Leave unassigned',
    },
    ...(estates ?? [])
      .filter((estate) => estate.isActive)
      .map((estate) => ({
        value: estate.id,
        label: estate.name,
        description:
          [estate.city, estate.state].filter(Boolean).join(', ') || undefined,
      })),
  ];

  async function handleEstateCreated(id: string) {
    await queryClient.invalidateQueries({ queryKey: ['property-estates'] });
    await queryClient.refetchQueries({ queryKey: ['property-estates', 'all'] });
    setValue('estateId', id, { shouldDirty: true, shouldValidate: true });
  }

  return (
    <>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <Label>Estate / community</Label>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 px-2 text-brand-700"
            disabled={busy}
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              setDialogOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add estate
          </Button>
        </div>
        <Controller
          name="estateId"
          control={control}
          render={({ field }) => (
            <SearchableSelect
              options={estateSelectOptions}
              value={field.value ?? ''}
              onChange={(value) => field.onChange(value || null)}
              name="estateId"
              label="Estate / community"
              placeholder={
                estatesLoading
                  ? 'Loading estates…'
                  : 'Select estate or community'
              }
              emptyMessage={
                estatesError ? 'Failed to load estates' : 'No estates found'
              }
              disabled={busy || estatesLoading}
            />
          )}
        />
        {estatesError ? (
          <div className="space-y-1 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
            <p>
              {estatesLoadError instanceof ApiError
                ? estatesLoadError.message
                : 'Failed to load estates.'}
            </p>
            <button
              type="button"
              className="font-medium text-brand-700 hover:underline"
              onClick={() => void refetchEstates()}
            >
              Retry
            </button>
          </div>
        ) : null}
        {errors.estateId ? (
          <p className="text-sm text-rose-600">{errors.estateId.message}</p>
        ) : null}
      </div>

      <EstateCreateDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        pending={createEstate.isPending}
        onCreate={(values) => createEstate.mutateAsync(values)}
        onCreated={handleEstateCreated}
      />
    </>
  );
}
