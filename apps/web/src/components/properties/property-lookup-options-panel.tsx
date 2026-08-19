'use client';

import { ApiError } from '@saas/api-client';
import {
  useCreatePropertyCategoryOption,
  useCreatePropertyKindOption,
  useDeletePropertyCategoryOption,
  useDeletePropertyKindOption,
  usePropertyCategoryOptionsPaginated,
  usePropertyKindOptionsPaginated,
  useUpdatePropertyCategoryOption,
  useUpdatePropertyKindOption,
} from '@saas/hooks';
import type { PropertyLookupOptionDto } from '@saas/types';
import {
  CreatePropertyCategoryOptionInput,
  CreatePropertyKindOptionInput,
  createPropertyCategoryOptionSchema,
  createPropertyKindOptionSchema,
} from '@saas/validation';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyRow,
  Input,
  Label,
  Pagination,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
} from '@saas/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { formatStatusSlug } from '../../lib/property-utils';

type LookupVariant = 'kind' | 'category';

type FormValues =
  | CreatePropertyKindOptionInput
  | CreatePropertyCategoryOptionInput;

function LookupOptionsPanel({
  variant,
  title,
  description,
  resourceSingular,
  resourcePlural,
  showDescription,
  data,
  isLoading,
  page,
  limit,
  onPageChange,
  onCreate,
  onUpdate,
  onDelete,
  createPending,
  updatePending,
  deletePending,
}: {
  variant: LookupVariant;
  title: string;
  description: string;
  resourceSingular: string;
  resourcePlural: string;
  showDescription: boolean;
  data?: { data: PropertyLookupOptionDto[]; meta: { totalPages: number; total: number } };
  isLoading: boolean;
  page: number;
  limit: number;
  onPageChange: (page: number) => void;
  onCreate: (values: FormValues) => Promise<unknown>;
  onUpdate: (id: string, values: FormValues) => Promise<unknown>;
  onDelete: (id: string) => Promise<unknown>;
  createPending: boolean;
  updatePending: boolean;
  deletePending: boolean;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const schema =
    variant === 'kind'
      ? createPropertyKindOptionSchema
      : createPropertyCategoryOptionSchema;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      label: '',
      description: '',
      sortOrder: 0,
      isActive: true,
    },
  });

  const labelValue = watch('label');
  const busy =
    isSubmitting || createPending || updatePending || deletePending;

  const editingItem = useMemo(
    () => data?.data.find((item) => item.id === editingId),
    [data?.data, editingId],
  );

  function startEdit(id: string) {
    const item = data?.data.find((row) => row.id === id);
    if (!item) {
      return;
    }
    setEditingId(id);
    reset({
      label: item.label,
      description: item.description ?? '',
      sortOrder: item.sortOrder,
      isActive: item.isActive,
    });
  }

  function cancelEdit() {
    setEditingId(null);
    reset({
      label: '',
      description: '',
      sortOrder: 0,
      isActive: true,
    });
  }

  async function onSubmit(values: FormValues) {
    setError(null);
    const normalizedLabel = values.label.trim().replace(/\s+/g, ' ').toLowerCase();
    const localDuplicate = data?.data.some(
      (item) =>
        item.id !== editingId &&
        item.label.trim().replace(/\s+/g, ' ').toLowerCase() === normalizedLabel,
    );
    if (localDuplicate) {
      setError(
        `A ${resourceSingular} with this label already exists`,
      );
      return;
    }
    try {
      if (editingId) {
        await onUpdate(editingId, values);
        cancelEdit();
        return;
      }
      await onCreate(values);
      reset({
        label: '',
        description: '',
        sortOrder: 0,
        isActive: true,
      });
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : `Failed to save ${resourceSingular}.`,
      );
    }
  }

  async function handleDelete(id: string, label: string) {
    if (!window.confirm(`Delete ${resourceSingular} "${label}"?`)) {
      return;
    }
    setError(null);
    try {
      await onDelete(id);
      if (editingId === id) {
        cancelEdit();
      }
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : `Failed to delete ${resourceSingular}.`,
      );
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
      <Card>
        <CardHeader
          title={editingId ? `Edit ${resourceSingular}` : `Add ${resourceSingular}`}
          description={
            editingId
              ? `Updating ${editingItem?.label}`
              : description
          }
        />
        <CardBody>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input
              label="Label"
              placeholder={
                variant === 'kind' ? 'e.g. Industrial' : 'e.g. Loft'
              }
              disabled={busy}
              error={errors.label?.message}
              {...register('label')}
            />

            {showDescription && (
              <div className="space-y-1.5">
                <Label htmlFor="description">Description</Label>
                <textarea
                  id="description"
                  rows={3}
                  disabled={busy}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  {...register('description')}
                />
                {errors.description?.message && (
                  <p className="text-sm text-rose-600">
                    {errors.description.message}
                  </p>
                )}
              </div>
            )}

            <Input
              label="Sort order"
              type="number"
              min={0}
              disabled={busy}
              {...register('sortOrder', { valueAsNumber: true })}
            />

            <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                disabled={busy}
                {...register('isActive')}
                className="h-4 w-4 rounded border-slate-300 text-brand-600"
              />
              Active (available when assigning to properties)
            </label>

            {error && (
              <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {error}
              </div>
            )}

            <div className="flex gap-2">
              <Button type="submit" loading={busy}>
                <Plus className="h-4 w-4" />
                {editingId ? 'Save changes' : `Add ${resourceSingular}`}
              </Button>
              {editingId && (
                <Button type="button" variant="outline" onClick={cancelEdit}>
                  Cancel
                </Button>
              )}
            </div>

            {!editingId && labelValue && (
              <p className="text-xs text-slate-500">
                Code will be generated as{' '}
                <code className="rounded bg-slate-100 px-1 py-0.5">
                  {formatStatusSlug(labelValue)}
                </code>
              </p>
            )}
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title={title} />
        <CardBody className="p-0">
          {isLoading ? (
            <p className="p-5 text-sm text-slate-500">Loading {resourcePlural}...</p>
          ) : (
            <>
              <Table>
                <thead>
                  <tr>
                    <SerialTh />
                    <Th>Label</Th>
                    {showDescription && <Th>Description</Th>}
                    <Th>Code</Th>
                    <Th>Properties</Th>
                    <Th>Active</Th>
                    <Th className="w-28">Actions</Th>
                  </tr>
                </thead>
                <tbody>
                  {!data?.data.length ? (
                    <EmptyRow
                      colSpan={showDescription ? 7 : 6}
                      message={`No ${resourcePlural} configured.`}
                    />
                  ) : (
                    data.data.map((item, index) => (
                      <tr key={item.id}>
                        <SerialTd page={page} pageSize={limit} index={index} />
                        <Td className="font-medium text-slate-900 dark:text-slate-100">
                          {item.label}
                        </Td>
                        {showDescription && (
                          <Td className="text-slate-600 dark:text-slate-400">
                            {item.description ?? '—'}
                          </Td>
                        )}
                        <Td>
                          <Badge tone="gray">{item.slug}</Badge>
                        </Td>
                        <Td>{item.propertyCount ?? 0}</Td>
                        <Td>{item.isActive ? 'Yes' : 'No'}</Td>
                        <Td>
                          <div className="flex gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="px-2"
                              onClick={() => startEdit(item.id)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            {!item.isSystem && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="px-2 text-rose-600"
                                disabled={busy}
                                onClick={() => handleDelete(item.id, item.label)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </Td>
                      </tr>
                    ))
                  )}
                </tbody>
              </Table>
              {data && (
                <Pagination
                  page={page}
                  totalPages={data.meta.totalPages}
                  total={data.meta.total}
                  pageSize={limit}
                  onPageChange={onPageChange}
                />
              )}
            </>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

export function PropertyKindOptionsPanel() {
  const [page, setPage] = useState(1);
  const limit = 10;
  const { data, isLoading } = usePropertyKindOptionsPaginated({ page, limit });
  const createOption = useCreatePropertyKindOption();
  const updateOption = useUpdatePropertyKindOption();
  const deleteOption = useDeletePropertyKindOption();

  return (
    <LookupOptionsPanel
      variant="kind"
      title="Property types"
      description="Create a custom property type for your portfolio"
      resourceSingular="property type"
      resourcePlural="property types"
      showDescription
      data={data}
      isLoading={isLoading}
      page={page}
      limit={limit}
      onPageChange={setPage}
      createPending={createOption.isPending}
      updatePending={updateOption.isPending}
      deletePending={deleteOption.isPending}
      onCreate={(values) => createOption.mutateAsync(values)}
      onUpdate={(id, values) =>
        updateOption.mutateAsync({
          id,
          input: {
            label: values.label,
            description: values.description,
            sortOrder: values.sortOrder,
            isActive: values.isActive,
          },
        })
      }
      onDelete={(id) => deleteOption.mutateAsync(id)}
    />
  );
}

export function PropertyCategoryOptionsPanel() {
  const [page, setPage] = useState(1);
  const limit = 10;
  const { data, isLoading } = usePropertyCategoryOptionsPaginated({
    page,
    limit,
  });
  const createOption = useCreatePropertyCategoryOption();
  const updateOption = useUpdatePropertyCategoryOption();
  const deleteOption = useDeletePropertyCategoryOption();

  return (
    <LookupOptionsPanel
      variant="category"
      title="Property categories"
      description="Create a custom category for your portfolio"
      resourceSingular="property category"
      resourcePlural="property categories"
      showDescription={false}
      data={data}
      isLoading={isLoading}
      page={page}
      limit={limit}
      onPageChange={setPage}
      createPending={createOption.isPending}
      updatePending={updateOption.isPending}
      deletePending={deleteOption.isPending}
      onCreate={(values) => createOption.mutateAsync(values)}
      onUpdate={(id, values) =>
        updateOption.mutateAsync({
          id,
          input: {
            label: values.label,
            description: values.description,
            sortOrder: values.sortOrder,
            isActive: values.isActive,
          },
        })
      }
      onDelete={(id) => deleteOption.mutateAsync(id)}
    />
  );
}
