'use client';

import {
  useCreateHrDepartment,
  useDeleteHrDepartment,
  useHrDepartments,
  useUpdateHrDepartment,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import {
  Badge,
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
  Textarea,
  Th,
} from '@saas/ui';
import { HrDepartmentDto } from '@saas/types';
import {
  CreateHrDepartmentInput,
  createHrDepartmentSchema,
  UpdateHrDepartmentInput,
  updateHrDepartmentSchema,
} from '@saas/validation';
import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { HrAddonGate } from '../../../../components/hr/hr-addon-gate';

type DepartmentModalMode = 'create' | 'edit';

export default function HrDepartmentsPage() {
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<DepartmentModalMode>('create');
  const [selectedDepartment, setSelectedDepartment] =
    useState<HrDepartmentDto | null>(null);
  const limit = 20;

  const { data, isLoading } = useHrDepartments({ page, limit });
  const createDepartment = useCreateHrDepartment();
  const updateDepartment = useUpdateHrDepartment();
  const deleteDepartment = useDeleteHrDepartment();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateHrDepartmentInput>({
    resolver: zodResolver(
      modalMode === 'create'
        ? createHrDepartmentSchema
        : updateHrDepartmentSchema,
    ),
  });

  function openCreateModal() {
    setModalMode('create');
    setSelectedDepartment(null);
    reset({ isActive: true });
    setError(null);
    setModalOpen(true);
  }

  function openEditModal(department: HrDepartmentDto) {
    setModalMode('edit');
    setSelectedDepartment(department);
    reset({
      name: department.name,
      description: department.description ?? undefined,
      isActive: department.isActive,
    });
    setError(null);
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setSelectedDepartment(null);
  }

  async function onSubmit(
    values: CreateHrDepartmentInput | UpdateHrDepartmentInput,
  ) {
    setError(null);
    try {
      if (modalMode === 'create') {
        await createDepartment.mutateAsync(values as CreateHrDepartmentInput);
      } else if (selectedDepartment) {
        await updateDepartment.mutateAsync({
          id: selectedDepartment.id,
          input: values as UpdateHrDepartmentInput,
        });
      }
      closeModal();
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : 'Failed to save department',
      );
    }
  }

  async function handleDelete(id: string, name: string) {
    if (!window.confirm(`Delete department "${name}"?`)) {
      return;
    }
    setError(null);
    try {
      await deleteDepartment.mutateAsync(id);
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : 'Failed to delete department',
      );
    }
  }

  return (
    <HrAddonGate
      title="Departments"
      description="Organize employees into teams and units"
      action={
        <Button onClick={openCreateModal}>
          <Plus className="mr-2 h-4 w-4" />
          Add department
        </Button>
      }
    >
      {error ? <p className="mb-4 text-sm text-red-600">{error}</p> : null}

      <Card>
        <CardBody className="p-0">
          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Department</Th>
                <Th>Parent</Th>
                <Th>Employees</Th>
                <Th>Status</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={6} message="Loading departments…" />
              ) : (data?.data.length ?? 0) === 0 ? (
                <EmptyRow colSpan={6} message="No departments yet" />
              ) : (
                data?.data.map((department, index) => (
                  <tr key={department.id}>
                    <SerialTd index={index} page={page} pageSize={limit} />
                    <Td>
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-slate-400" />
                        <span className="font-medium text-slate-900">
                          {department.name}
                        </span>
                      </div>
                      {department.description ? (
                        <p className="mt-1 max-w-md truncate text-xs text-slate-500">
                          {department.description}
                        </p>
                      ) : null}
                    </Td>
                    <Td>{department.parentName ?? '—'}</Td>
                    <Td>{department.employeeCount}</Td>
                    <Td>
                      <Badge tone={department.isActive ? 'green' : 'gray'}>
                        {department.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </Td>
                    <Td>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Edit ${department.name}`}
                          onClick={() => openEditModal(department)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={deleteDepartment.isPending}
                          aria-label={`Delete ${department.name}`}
                          onClick={() =>
                            handleDelete(department.id, department.name)
                          }
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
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

      {data?.meta ? (
        <div className="mt-4">
          <Pagination
            page={data.meta.page}
            totalPages={data.meta.totalPages}
            onPageChange={setPage}
          />
        </div>
      ) : null}

      <Dialog
        open={modalOpen}
        onClose={closeModal}
        title={modalMode === 'create' ? 'Add department' : 'Edit department'}
        description="Define a team or organizational unit"
        size="md"
      >
        <form className="grid gap-4" onSubmit={handleSubmit(onSubmit)}>
          <div>
            <Label htmlFor="name">Name</Label>
            <Input id="name" {...register('name')} />
            {errors.name ? (
              <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
            ) : null}
          </div>
          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" rows={3} {...register('description')} />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" {...register('isActive')} />
            Active
          </label>

          {error ? <p className="text-sm text-red-600">{error}</p> : null}

          <div className="flex gap-2">
            <Button
              type="submit"
              disabled={
                isSubmitting ||
                createDepartment.isPending ||
                updateDepartment.isPending
              }
            >
              {modalMode === 'create' ? 'Create department' : 'Save changes'}
            </Button>
            <Button type="button" variant="outline" onClick={closeModal}>
              Cancel
            </Button>
          </div>
        </form>
      </Dialog>
    </HrAddonGate>
  );
}
