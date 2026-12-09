'use client';

import {
  useCreatePropertyEstate,
  useDeletePropertyEstate,
  usePropertyEstates,
  useUpdatePropertyEstate,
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
import { PropertyEstateSummaryDto } from '@saas/types';
import {
  CreatePropertyEstateInput,
  createPropertyEstateSchema,
  UpdatePropertyEstateInput,
  updatePropertyEstateSchema,
} from '@saas/validation';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Building2,
  Eye,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { PropertyEstatesEmptyState } from '../../../../components/properties/property-estates-empty-state';
import { EstatesAddonGate } from '../../../../components/properties/estates-addon-gate';

type EstateModalMode = 'create' | 'edit';

function formatLocation(estate: PropertyEstateSummaryDto): string {
  const parts = [estate.city, estate.state].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : '—';
}

export default function PropertyEstatesPage() {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<EstateModalMode>('create');
  const [selectedEstate, setSelectedEstate] =
    useState<PropertyEstateSummaryDto | null>(null);
  const limit = 20;

  const { data, isLoading } = usePropertyEstates({ page, limit, search });
  const createEstate = useCreatePropertyEstate();
  const updateEstate = useUpdatePropertyEstate();
  const deleteEstate = useDeletePropertyEstate();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreatePropertyEstateInput>({
    resolver: zodResolver(
      modalMode === 'create'
        ? createPropertyEstateSchema
        : updatePropertyEstateSchema,
    ),
    defaultValues: { country: 'NG', isActive: true },
  });

  const summary = useMemo(() => {
    const estates = data?.data ?? [];
    return {
      total: data?.meta.total ?? 0,
      active: estates.filter((estate) => estate.isActive).length,
      properties: estates.reduce(
        (sum, estate) => sum + estate.propertyCount,
        0,
      ),
    };
  }, [data?.data, data?.meta.total]);

  function applySearch(event: React.FormEvent) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  function openCreateModal() {
    setModalMode('create');
    setSelectedEstate(null);
    reset({ country: 'NG', isActive: true });
    setError(null);
    setModalOpen(true);
  }

  function openEditModal(estate: PropertyEstateSummaryDto) {
    setModalMode('edit');
    setSelectedEstate(estate);
    reset({
      name: estate.name,
      description: estate.description ?? undefined,
      city: estate.city ?? undefined,
      state: estate.state ?? undefined,
      country: estate.country,
      isActive: estate.isActive,
    });
    setError(null);
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setSelectedEstate(null);
  }

  async function onSubmit(
    values: CreatePropertyEstateInput | UpdatePropertyEstateInput,
  ) {
    setError(null);
    try {
      if (modalMode === 'create') {
        await createEstate.mutateAsync(values as CreatePropertyEstateInput);
      } else if (selectedEstate) {
        await updateEstate.mutateAsync({
          id: selectedEstate.id,
          input: values as UpdatePropertyEstateInput,
        });
      }
      closeModal();
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : 'Failed to save estate',
      );
    }
  }

  async function handleDelete(id: string, name: string) {
    if (
      !window.confirm(
        `Delete estate "${name}"? Assigned properties will be unlinked.`,
      )
    ) {
      return;
    }
    setError(null);
    try {
      await deleteEstate.mutateAsync(id);
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : 'Failed to delete estate',
      );
    }
  }

  return (
    <EstatesAddonGate
      title="Estates / Communities"
      description="Group properties into estates, communities, and developments"
      action={
        <Button onClick={openCreateModal}>
          <Plus className="mr-2 h-4 w-4" />
          Add estate
        </Button>
      }
    >
      {error ? (
        <p className="mb-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </p>
      ) : null}

      {!isLoading && ((data?.meta.total ?? 0) > 0 || search) ? (
        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <Card>
            <CardBody className="flex items-center gap-4 py-4">
              <div className="rounded-xl bg-brand-500/10 p-3 text-brand-600">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Total estates</p>
                <p className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
                  {summary.total}
                </p>
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardBody className="flex items-center gap-4 py-4">
              <div className="rounded-xl bg-emerald-500/10 p-3 text-emerald-600">
                <MapPin className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Active on this page</p>
                <p className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
                  {summary.active}
                </p>
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardBody className="flex items-center gap-4 py-4">
              <div className="rounded-xl bg-sky-500/10 p-3 text-sky-600">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Properties grouped</p>
                <p className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
                  {summary.properties}
                </p>
              </div>
            </CardBody>
          </Card>
        </div>
      ) : null}

      {!isLoading && ((data?.meta.total ?? 0) > 0 || search) ? (
        <form
          onSubmit={applySearch}
          className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <Input
              label="Search estates"
              placeholder="Name, city, or description…"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
            />
          </div>
          <Button type="submit" variant="outline" className="gap-2 sm:mb-0.5">
            <Search className="h-4 w-4" />
            Search
          </Button>
        </form>
      ) : null}

      {isLoading ? (
        <Card>
          <CardBody className="p-5">
            <p className="text-sm text-slate-500">Loading estates…</p>
          </CardBody>
        </Card>
      ) : (data?.data.length ?? 0) === 0 && !search ? (
        <PropertyEstatesEmptyState onCreate={openCreateModal} />
      ) : (
        <Card>
          <CardBody className="p-0">
            <Table>
              <thead>
                <tr>
                  <SerialTh />
                  <Th>Estate</Th>
                  <Th>Location</Th>
                  <Th>Properties</Th>
                  <Th>Status</Th>
                  <Th className="w-28">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {(data?.data.length ?? 0) === 0 ? (
                  <EmptyRow
                    colSpan={6}
                    message="No estates match your search."
                  />
                ) : (
                  data?.data.map((estate, index) => (
                    <tr key={estate.id}>
                      <SerialTd index={index} page={page} pageSize={limit} />
                      <Td>
                        <div className="flex items-center gap-2">
                          <Building2 className="h-4 w-4 shrink-0 text-slate-400" />
                          <div className="min-w-0">
                            <Link
                              href={`/dashboard/properties/estates/${estate.id}`}
                              className="font-medium text-brand-600 hover:underline dark:text-brand-400"
                            >
                              {estate.name}
                            </Link>
                            {estate.description ? (
                              <p className="mt-0.5 max-w-md truncate text-xs text-slate-500">
                                {estate.description}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </Td>
                      <Td>{formatLocation(estate)}</Td>
                      <Td>{estate.propertyCount}</Td>
                      <Td>
                        <Badge tone={estate.isActive ? 'green' : 'gray'}>
                          {estate.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </Td>
                      <Td>
                        <div className="flex items-center gap-1">
                          <Link
                            href={`/dashboard/properties/estates/${estate.id}`}
                          >
                            <Button
                              variant="ghost"
                              size="sm"
                              className="px-2"
                              aria-label={`View ${estate.name}`}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Link>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="px-2"
                            aria-label={`Edit ${estate.name}`}
                            onClick={() => openEditModal(estate)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="px-2 text-rose-600"
                            disabled={deleteEstate.isPending}
                            aria-label={`Delete ${estate.name}`}
                            onClick={() => handleDelete(estate.id, estate.name)}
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
          </CardBody>
        </Card>
      )}

      {data?.meta && data.meta.total > 0 ? (
        <div className="mt-6">
          <Pagination
            page={data.meta.page}
            totalPages={data.meta.totalPages}
            total={data.meta.total}
            pageSize={limit}
            onPageChange={setPage}
          />
        </div>
      ) : null}

      <Dialog
        open={modalOpen}
        onClose={closeModal}
        title={modalMode === 'create' ? 'Add estate' : 'Edit estate'}
        description="Define a community, estate, or development grouping"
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
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="city">City</Label>
              <Input id="city" {...register('city')} />
            </div>
            <div>
              <Label htmlFor="state">State / region</Label>
              <Input id="state" {...register('state')} />
            </div>
          </div>
          <div>
            <Label htmlFor="country">Country code</Label>
            <Input id="country" maxLength={2} {...register('country')} />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
            <input type="checkbox" {...register('isActive')} />
            Active
          </label>

          {error ? <p className="text-sm text-red-600">{error}</p> : null}

          <div className="flex gap-2">
            <Button
              type="submit"
              disabled={
                isSubmitting || createEstate.isPending || updateEstate.isPending
              }
            >
              {modalMode === 'create' ? 'Create estate' : 'Save changes'}
            </Button>
            <Button type="button" variant="outline" onClick={closeModal}>
              Cancel
            </Button>
          </div>
        </form>
      </Dialog>
    </EstatesAddonGate>
  );
}
