'use client';

import {
  useCreateCrmPipelineStage,
  useCrmPipelineStagesPaginated,
  useDeleteCrmPipelineStage,
  useUpdateCrmPipelineStage,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { PageHeader } from '@saas/navigation';
import {
  CreateCrmPipelineStageInput,
  createCrmPipelineStageSchema,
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
  CRM_PIPELINE_COLORS,
  getStageBadgeTone,
} from '../../../../lib/crm-utils';

export default function CrmSettingsPage() {
  const [page, setPage] = useState(1);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const limit = 10;

  const { data, isLoading } = useCrmPipelineStagesPaginated({ page, limit });
  const createStage = useCreateCrmPipelineStage();
  const updateStage = useUpdateCrmPipelineStage();
  const deleteStage = useDeleteCrmPipelineStage();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CreateCrmPipelineStageInput>({
    resolver: zodResolver(createCrmPipelineStageSchema),
    defaultValues: { color: 'gray', sortOrder: 0 },
  });

  const colorOptions = useMemo(
    () =>
      CRM_PIPELINE_COLORS.map((item) => ({
        value: item.value,
        label: item.label,
      })),
    [],
  );

  async function onCreate(values: CreateCrmPipelineStageInput) {
    setError(null);
    try {
      await createStage.mutateAsync(values);
      reset({ color: 'gray', sortOrder: 0, label: '' });
    } catch (createError) {
      setError(
        createError instanceof ApiError
          ? createError.message
          : 'Failed to create stage',
      );
    }
  }

  async function handleDelete(id: string, isSystem: boolean) {
    if (isSystem) {
      setError('System stages cannot be deleted');
      return;
    }
    if (!window.confirm('Delete this pipeline stage?')) return;
    setError(null);
    try {
      await deleteStage.mutateAsync(id);
    } catch (deleteError) {
      setError(
        deleteError instanceof ApiError
          ? deleteError.message
          : 'Failed to delete stage',
      );
    }
  }

  return (
    <>
      <PageHeader
        title="Pipeline settings"
        description="Customize stages to match how your team sells"
      />

      <Card className="mb-6">
        <CardHeader title="Add pipeline stage" />
        <CardBody>
          <form
            className="grid gap-4 md:grid-cols-4"
            onSubmit={handleSubmit(onCreate)}
          >
            <div className="md:col-span-2">
              <Label htmlFor="label">Label</Label>
              <Input id="label" {...register('label')} />
              {errors.label ? (
                <p className="mt-1 text-sm text-red-600">
                  {errors.label.message}
                </p>
              ) : null}
            </div>
            <div>
              <Label>Color</Label>
              <SearchableSelect
                value={watch('color') ?? 'gray'}
                onChange={(value) => setValue('color', value)}
                options={colorOptions}
                name="color"
                label="Color"
              />
            </div>
            <div>
              <Label htmlFor="sortOrder">Sort order</Label>
              <Input id="sortOrder" type="number" {...register('sortOrder')} />
            </div>
            <div className="md:col-span-4">
              <Button type="submit" disabled={createStage.isPending}>
                <Plus className="mr-2 h-4 w-4" />
                Add stage
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>

      {error ? <p className="mb-4 text-sm text-red-600">{error}</p> : null}

      <Card>
        <CardHeader title="Pipeline stages" />
        <CardBody className="p-0">
          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Stage</Th>
                <Th>Leads</Th>
                <Th>Default</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={5} message="Loading stages…" />
              ) : (data?.data.length ?? 0) === 0 ? (
                <EmptyRow colSpan={5} message="No stages configured" />
              ) : (
                data?.data.map((stage, index) => (
                  <tr key={stage.id}>
                    <SerialTd index={index} page={page} limit={limit} />
                    <Td>
                      <Badge tone={getStageBadgeTone(stage.color)}>
                        {stage.label}
                      </Badge>
                      {stage.isSystem ? (
                        <span className="ml-2 text-xs text-slate-500">
                          System
                        </span>
                      ) : null}
                    </Td>
                    <Td>{stage.leadCount ?? 0}</Td>
                    <Td>{stage.isDefault ? 'Yes' : '—'}</Td>
                    <Td>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingId(stage.id)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={stage.isSystem}
                          onClick={() => handleDelete(stage.id, stage.isSystem)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      {editingId === stage.id ? (
                        <div className="mt-2 flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={async () => {
                              await updateStage.mutateAsync({
                                id: stage.id,
                                input: { isDefault: true },
                              });
                              setEditingId(null);
                            }}
                          >
                            Set default
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setEditingId(null)}
                          >
                            Close
                          </Button>
                        </div>
                      ) : null}
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </CardBody>
      </Card>

      {data?.meta ? (
        <div className="mt-4">
          <Pagination
            page={data.meta.page}
            totalPages={data.meta.totalPages}
            onPageChange={setPage}
          />
        </div>
      ) : null}
    </>
  );
}
