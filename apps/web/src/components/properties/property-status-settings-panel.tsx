'use client';

import {
  useCreatePropertyStatusOption,
  useDeletePropertyStatusOption,
  usePropertyStatusOptionsPaginated,
  useUpdatePropertyStatusOption,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import {
  CreatePropertyStatusOptionInput,
  createPropertyStatusOptionSchema,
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
  SearchableSelect,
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
import {
  formatStatusSlug,
  getStatusBadgeTone,
  isProtectedPropertyStatus,
} from '../../lib/property-utils';

const COLOR_OPTIONS = [
  { value: 'gray', label: 'Gray' },
  { value: 'green', label: 'Green' },
  { value: 'blue', label: 'Blue' },
  { value: 'amber', label: 'Amber' },
  { value: 'violet', label: 'Violet' },
  { value: 'red', label: 'Red' },
  { value: 'brand', label: 'Brand' },
];

export function PropertyStatusSettingsPanel() {
  const [page, setPage] = useState(1);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const limit = 10;

  const { data, isLoading } = usePropertyStatusOptionsPaginated({
    page,
    limit,
  });
  const createStatus = useCreatePropertyStatusOption();
  const updateStatus = useUpdatePropertyStatusOption();
  const deleteStatus = useDeletePropertyStatusOption();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(createPropertyStatusOptionSchema),
    defaultValues: {
      label: '',
      color: 'gray',
      sortOrder: 0,
      isDefault: false,
    },
  });

  const labelValue = watch('label');
  const colorValue = watch('color');

  const busy =
    isSubmitting ||
    createStatus.isPending ||
    updateStatus.isPending ||
    deleteStatus.isPending;

  const editingStatus = useMemo(
    () => data?.data.find((status) => status.id === editingId),
    [data?.data, editingId],
  );

  function startEdit(id: string) {
    const status = data?.data.find((item) => item.id === id);
    if (
      !status ||
      status.isSystem ||
      isProtectedPropertyStatus(status.slug)
    ) {
      return;
    }
    setEditingId(id);
    reset({
      label: status.label,
      color: status.color as CreatePropertyStatusOptionInput['color'],
      sortOrder: status.sortOrder,
      isDefault: status.isDefault,
    });
  }

  function cancelEdit() {
    setEditingId(null);
    reset({
      label: '',
      color: 'gray',
      sortOrder: 0,
      isDefault: false,
    });
  }

  async function onSubmit(values: CreatePropertyStatusOptionInput) {
    setError(null);
    const normalizedLabel = values.label.trim().replace(/\s+/g, ' ').toLowerCase();
    const localDuplicate = data?.data.some(
      (status) =>
        status.id !== editingId &&
        status.label.trim().replace(/\s+/g, ' ').toLowerCase() === normalizedLabel,
    );
    if (localDuplicate) {
      setError('A property status with this label already exists');
      return;
    }
    try {
      if (editingId) {
        await updateStatus.mutateAsync({
          id: editingId,
          input: {
            label: values.label,
            color: values.color,
            sortOrder: values.sortOrder,
            isDefault: values.isDefault,
          },
        });
        cancelEdit();
        return;
      }

      await createStatus.mutateAsync(values);
      reset({
        label: '',
        color: 'gray',
        sortOrder: 0,
        isDefault: false,
      });
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Failed to save status.',
      );
    }
  }

  async function handleDelete(id: string, label: string) {
    if (!window.confirm(`Delete status "${label}"?`)) {
      return;
    }
    setError(null);
    try {
      await deleteStatus.mutateAsync(id);
      if (editingId === id) {
        cancelEdit();
      }
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Failed to delete status.',
      );
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
      <Card>
        <CardHeader
          title={editingId ? 'Edit status' : 'Add status'}
          description={
            editingId
              ? `Updating ${editingStatus?.label}`
              : 'Create a custom status for your portfolio'
          }
        />
        <CardBody>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input
              label="Label"
              placeholder="e.g. Sold"
              disabled={busy}
              error={errors.label?.message}
              {...register('label')}
            />

            <div className="space-y-1.5">
              <Label>Color</Label>
              <SearchableSelect
                options={COLOR_OPTIONS}
                value={colorValue}
                name="color"
                label="Color"
                onChange={(value) =>
                  setValue(
                    'color',
                    value as CreatePropertyStatusOptionInput['color'],
                  )
                }
                disabled={busy}
              />
            </div>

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
                {...register('isDefault')}
                className="h-4 w-4 rounded border-slate-300 text-brand-600"
              />
              Set as default status for new properties
            </label>

            {error ? (
              <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {error}
              </div>
            ) : null}

            <div className="flex gap-2">
              <Button type="submit" loading={busy}>
                <Plus className="h-4 w-4" />
                {editingId ? 'Save changes' : 'Add status'}
              </Button>
              {editingId ? (
                <Button type="button" variant="outline" onClick={cancelEdit}>
                  Cancel
                </Button>
              ) : null}
            </div>

            {!editingId && labelValue ? (
              <p className="text-xs text-slate-500">
                Slug will be generated as{' '}
                <code className="rounded bg-slate-100 px-1 py-0.5">
                  {formatStatusSlug(labelValue)}
                </code>
              </p>
            ) : null}
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Property statuses" />
        <CardBody className="p-0">
          {isLoading ? (
            <p className="p-5 text-sm text-slate-500">Loading statuses...</p>
          ) : (
            <>
              <Table>
                <thead>
                  <tr>
                    <SerialTh />
                    <Th>Label</Th>
                    <Th>Properties</Th>
                    <Th>Default</Th>
                    <Th className="w-28">Actions</Th>
                  </tr>
                </thead>
                <tbody>
                  {!data?.data.length ? (
                    <EmptyRow colSpan={5} message="No statuses configured." />
                  ) : (
                    data.data.map((status, index) => (
                      <tr key={status.id}>
                        <SerialTd
                          page={page}
                          pageSize={limit}
                          index={index}
                        />
                        <Td>
                          <Badge tone={getStatusBadgeTone(status.color)}>
                            {status.label}
                          </Badge>
                        </Td>
                        <Td>{status.propertyCount ?? 0}</Td>
                        <Td>{status.isDefault ? 'Yes' : '—'}</Td>
                        <Td>
                          {status.isSystem ||
                          isProtectedPropertyStatus(status.slug) ? (
                            <span className="text-xs text-slate-400">
                              System
                            </span>
                          ) : (
                            <div className="flex gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="px-2"
                                onClick={() => startEdit(status.id)}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="px-2 text-rose-600"
                                disabled={busy}
                                onClick={() =>
                                  handleDelete(status.id, status.label)
                                }
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          )}
                        </Td>
                      </tr>
                    ))
                  )}
                </tbody>
              </Table>
              {data ? (
                <Pagination
                  page={page}
                  totalPages={data.meta.totalPages}
                  total={data.meta.total}
                  pageSize={limit}
                  onPageChange={setPage}
                />
              ) : null}
            </>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
