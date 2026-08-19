'use client';

import { ApiError } from '@saas/api-client';
import {
  useCreatePropertyCategoryOption,
  useCreatePropertyKindOption,
  usePropertyCategoryOptionsAll,
  usePropertyKindOptionsAll,
} from '@saas/hooks';
import {
  Button,
  Dialog,
  Input,
  Label,
  SearchableSelect,
} from '@saas/ui';
import {
  CreatePropertyInput,
  CreatePropertyKindOptionInput,
  createPropertyCategoryOptionSchema,
  createPropertyKindOptionSchema,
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

function KindCreateDialog({
  open,
  onClose,
  pending,
  onCreate,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  pending: boolean;
  onCreate: (values: CreatePropertyKindOptionInput) => Promise<{ slug: string }>;
  onCreated: (slug: string) => void | Promise<void>;
}) {
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreatePropertyKindOptionInput>({
    resolver: zodResolver(createPropertyKindOptionSchema),
    defaultValues: { label: '', description: '' },
  });

  const busy = isSubmitting || pending;

  function handleClose() {
    reset({ label: '', description: '' });
    setError(null);
    onClose();
  }

  async function onSubmit(values: CreatePropertyKindOptionInput) {
    setError(null);
    try {
      const created = await onCreate(values);
      await onCreated(created.slug);
      handleClose();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Failed to create property type.',
      );
    }
  }

  return (
    <Dialog open={open} onClose={handleClose} title="Add property type">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          void handleSubmit(onSubmit)(event);
        }}
        className="space-y-4"
      >
        <Input
          label="Type name"
          disabled={busy}
          error={errors.label?.message}
          {...register('label')}
        />
        <Input
          label="Description"
          disabled={busy}
          error={errors.description?.message}
          {...register('description')}
        />
        {error && (
          <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </div>
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" loading={busy}>
            Add type
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function CategoryCreateDialog({
  open,
  onClose,
  pending,
  onCreate,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  pending: boolean;
  onCreate: (values: CreatePropertyKindOptionInput) => Promise<{ slug: string }>;
  onCreated: (slug: string) => void | Promise<void>;
}) {
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreatePropertyKindOptionInput>({
    resolver: zodResolver(createPropertyCategoryOptionSchema),
    defaultValues: { label: '', description: '' },
  });

  const busy = isSubmitting || pending;

  function handleClose() {
    reset({ label: '', description: '' });
    setError(null);
    onClose();
  }

  async function onSubmit(values: CreatePropertyKindOptionInput) {
    setError(null);
    try {
      const created = await onCreate(values);
      await onCreated(created.slug);
      handleClose();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Failed to create property category.',
      );
    }
  }

  return (
    <Dialog open={open} onClose={handleClose} title="Add property category">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          void handleSubmit(onSubmit)(event);
        }}
        className="space-y-4"
      >
        <Input
          label="Category name"
          disabled={busy}
          error={errors.label?.message}
          {...register('label')}
        />
        <Input
          label="Description"
          disabled={busy}
          error={errors.description?.message}
          {...register('description')}
        />
        {error && (
          <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </div>
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" loading={busy}>
            Add category
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

export function PropertyKindCategoryFields({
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
  const {
    data: kindOptions,
    isLoading: kindsLoading,
    isError: kindsError,
    error: kindsLoadError,
    refetch: refetchKinds,
  } = usePropertyKindOptionsAll();
  const {
    data: categoryOptions,
    isLoading: categoriesLoading,
    isError: categoriesError,
    error: categoriesLoadError,
    refetch: refetchCategories,
  } = usePropertyCategoryOptionsAll();
  const createKind = useCreatePropertyKindOption();
  const createCategory = useCreatePropertyCategoryOption();
  const [kindDialogOpen, setKindDialogOpen] = useState(false);
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);

  const kindSelectOptions = (kindOptions ?? []).map((option) => ({
    value: option.slug,
    label: option.label,
    description: option.description ?? undefined,
  }));

  const categorySelectOptions = (categoryOptions ?? []).map((option) => ({
    value: option.slug,
    label: option.label,
    description: option.description ?? undefined,
  }));

  async function handleKindCreated(slug: string) {
    await queryClient.invalidateQueries({ queryKey: ['property-kind-options'] });
    await queryClient.refetchQueries({
      queryKey: ['property-kind-options', 'all'],
    });
    setValue('kind', slug, { shouldDirty: true, shouldValidate: true });
  }

  async function handleCategoryCreated(slug: string) {
    await queryClient.invalidateQueries({
      queryKey: ['property-category-options'],
    });
    await queryClient.refetchQueries({
      queryKey: ['property-category-options', 'all'],
    });
    setValue('category', slug, { shouldDirty: true, shouldValidate: true });
  }

  return (
    <>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <Label>Property type</Label>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 px-2 text-brand-700"
            disabled={busy}
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              setKindDialogOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add type
          </Button>
        </div>
        <Controller
          name="kind"
          control={control}
          render={({ field }) => (
            <SearchableSelect
              options={kindSelectOptions}
              value={field.value ?? ''}
              onChange={(value) => field.onChange(value || null)}
              name="kind"
              label="Property type"
              placeholder={
                kindsLoading
                  ? 'Loading property types…'
                  : 'Select property type'
              }
              emptyMessage={
                kindsError
                  ? 'Failed to load property types'
                  : 'No property types found'
              }
              disabled={busy || kindsLoading}
            />
          )}
        />
        {kindsError ? (
          <div className="space-y-1 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
            <p>
              {kindsLoadError instanceof ApiError
                ? kindsLoadError.message
                : 'Failed to load property types.'}
            </p>
            <button
              type="button"
              className="font-medium text-brand-700 hover:underline"
              onClick={() => void refetchKinds()}
            >
              Retry
            </button>
          </div>
        ) : null}
        {errors.kind && (
          <p className="text-sm text-rose-600">{errors.kind.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <Label>Property category</Label>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 px-2 text-brand-700"
            disabled={busy}
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              setCategoryDialogOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add category
          </Button>
        </div>
        <Controller
          name="category"
          control={control}
          render={({ field }) => (
            <SearchableSelect
              options={categorySelectOptions}
              value={field.value ?? ''}
              onChange={(value) => field.onChange(value || null)}
              name="category"
              label="Property category"
              placeholder={
                categoriesLoading
                  ? 'Loading property categories…'
                  : 'Select property category'
              }
              emptyMessage={
                categoriesError
                  ? 'Failed to load property categories'
                  : 'No property categories found'
              }
              disabled={busy || categoriesLoading}
            />
          )}
        />
        {categoriesError ? (
          <div className="space-y-1 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
            <p>
              {categoriesLoadError instanceof ApiError
                ? categoriesLoadError.message
                : 'Failed to load property categories.'}
            </p>
            <button
              type="button"
              className="font-medium text-brand-700 hover:underline"
              onClick={() => void refetchCategories()}
            >
              Retry
            </button>
          </div>
        ) : null}
        {errors.category && (
          <p className="text-sm text-rose-600">{errors.category.message}</p>
        )}
      </div>

      <KindCreateDialog
        open={kindDialogOpen}
        onClose={() => setKindDialogOpen(false)}
        pending={createKind.isPending}
        onCreate={(values) => createKind.mutateAsync(values)}
        onCreated={handleKindCreated}
      />

      <CategoryCreateDialog
        open={categoryDialogOpen}
        onClose={() => setCategoryDialogOpen(false)}
        pending={createCategory.isPending}
        onCreate={(values) => createCategory.mutateAsync(values)}
        onCreated={handleCategoryCreated}
      />
    </>
  );
}
