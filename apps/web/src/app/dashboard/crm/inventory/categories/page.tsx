'use client';

import {
  useCreateCrmProductCategory,
  useCrmProductCategories,
  useDeleteCrmProductCategory,
  useUpdateCrmProductCategory,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { PageHeader } from '@saas/navigation';
import {
  Badge,
  Button,
  Card,
  CardBody,
  EmptyRow,
  Input,
  Label,
  Pagination,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
  Textarea,
} from '@saas/ui';
import {
  CreateCrmProductCategoryInput,
  createCrmProductCategorySchema,
  updateCrmProductCategorySchema,
} from '@saas/validation';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

export default function CrmProductCategoriesPage() {
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const limit = 20;

  const { data, isLoading } = useCrmProductCategories({ page, limit });
  const createCategory = useCreateCrmProductCategory();
  const updateCategory = useUpdateCrmProductCategory();
  const deleteCategory = useDeleteCrmProductCategory();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateCrmProductCategoryInput>({
    resolver: zodResolver(createCrmProductCategorySchema),
    defaultValues: { sortOrder: 0 },
  });

  async function onSubmit(values: CreateCrmProductCategoryInput) {
    setError(null);
    try {
      await createCategory.mutateAsync(values);
      reset({ sortOrder: 0 });
      setShowForm(false);
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : 'Failed to create category',
      );
    }
  }

  async function handleDelete(id: string, isDefault: boolean) {
    if (isDefault) {
      setError('The default category cannot be deleted');
      return;
    }
    if (
      !window.confirm('Delete this category? Products will be uncategorized.')
    ) {
      return;
    }
    try {
      await deleteCategory.mutateAsync(id);
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : 'Failed to delete category',
      );
    }
  }

  function startEdit(id: string, name: string) {
    setEditingId(id);
    setEditName(name);
  }

  async function saveEdit(id: string) {
    setError(null);
    const parsed = updateCrmProductCategorySchema.safeParse({ name: editName });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid name');
      return;
    }
    try {
      await updateCategory.mutateAsync({ id, input: parsed.data });
      setEditingId(null);
      setEditName('');
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : 'Failed to update category',
      );
    }
  }

  return (
    <>
      <PageHeader
        title="Product categories"
        description="Organize your product catalog"
        action={
          <Button onClick={() => setShowForm((current) => !current)}>
            <Plus className="mr-2 h-4 w-4" />
            Add category
          </Button>
        }
      />

      {showForm ? (
        <Card className="mb-6">
          <CardBody>
            <form
              className="grid gap-4 md:grid-cols-2"
              onSubmit={handleSubmit(onSubmit)}
            >
              <div>
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  placeholder="Category name"
                  {...register('name')}
                />
                {errors.name ? (
                  <p className="mt-1 text-sm text-red-600">
                    {errors.name.message}
                  </p>
                ) : null}
              </div>
              <div>
                <Label htmlFor="sortOrder">Sort order</Label>
                <Input
                  id="sortOrder"
                  type="number"
                  {...register('sortOrder')}
                />
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  rows={2}
                  {...register('description')}
                />
              </div>
              {error ? (
                <p className="md:col-span-2 text-sm text-red-600">{error}</p>
              ) : null}
              <div className="md:col-span-2 flex gap-2">
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Saving…' : 'Create category'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      ) : null}

      {error && !showForm ? (
        <p className="mb-4 text-sm text-red-600">{error}</p>
      ) : null}

      <Card>
        <CardBody className="p-0">
          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Name</Th>
                <Th>Description</Th>
                <Th>Products</Th>
                <Th>Sort</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={6} message="Loading categories…" />
              ) : (data?.data.length ?? 0) === 0 ? (
                <EmptyRow colSpan={6} message="No categories yet" />
              ) : (
                data?.data.map((category, index) => (
                  <tr key={category.id}>
                    <SerialTd index={index} page={page} limit={limit} />
                    <Td>
                      {editingId === category.id ? (
                        <div className="flex items-center gap-2">
                          <Input
                            value={editName}
                            onChange={(event) =>
                              setEditName(event.target.value)
                            }
                            className="max-w-xs"
                          />
                          <Button
                            size="sm"
                            disabled={updateCategory.isPending}
                            onClick={() => saveEdit(category.id)}
                          >
                            Save
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setEditingId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{category.name}</span>
                          {category.isDefault ? (
                            <Badge tone="blue">Default</Badge>
                          ) : null}
                        </div>
                      )}
                    </Td>
                    <Td>{category.description ?? '—'}</Td>
                    <Td>{category.productCount}</Td>
                    <Td>{category.sortOrder}</Td>
                    <Td>
                      <div className="flex gap-1">
                        {editingId !== category.id ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              startEdit(category.id, category.name)
                            }
                          >
                            Rename
                          </Button>
                        ) : null}
                        {!category.isDefault ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={deleteCategory.isPending}
                            onClick={() =>
                              handleDelete(category.id, category.isDefault)
                            }
                          >
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        ) : null}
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
    </>
  );
}
