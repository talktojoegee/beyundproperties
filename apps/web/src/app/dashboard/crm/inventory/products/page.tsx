'use client';

import { CRM_PRODUCT_TYPES } from '@saas/constants';
import { useCrmProductCategories, useCrmProducts } from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CurrencyDisplay,
  EmptyRow,
  Input,
  Pagination,
  SearchableSelect,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
} from '@saas/ui';
import { Eye, Plus } from 'lucide-react';
import Link from 'next/link';
import { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';

const STOCK_TONES: Record<string, 'green' | 'amber' | 'red' | 'gray'> = {
  in_stock: 'green',
  low_stock: 'amber',
  out_of_stock: 'red',
  not_tracked: 'gray',
};

const TYPE_LABELS = Object.fromEntries(
  CRM_PRODUCT_TYPES.map((item) => [item.value, item.label]),
);

function CrmProductsPage() {
  const searchParams = useSearchParams();
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [lowStock, setLowStock] = useState(
    searchParams.get('lowStock') === '1',
  );
  const [page, setPage] = useState(1);
  const limit = 20;

  const { data, isLoading } = useCrmProducts({
    page,
    limit,
    search: search || undefined,
    type: type || undefined,
    categoryId: categoryId || undefined,
    lowStock: lowStock || undefined,
  });

  const { data: categories } = useCrmProductCategories({ page: 1, limit: 100 });

  const typeOptions = useMemo(
    () => [
      { value: '', label: 'All types' },
      ...CRM_PRODUCT_TYPES.map((item) => ({
        value: item.value,
        label: item.label,
      })),
    ],
    [],
  );

  const categoryOptions = useMemo(
    () => [
      { value: '', label: 'All categories' },
      ...(categories?.data ?? []).map((category) => ({
        value: category.id,
        label: category.name,
      })),
    ],
    [categories?.data],
  );

  return (
    <>
      <PageHeader
        title="Products"
        description="Physical, service, and virtual products in your catalog"
        action={
          <Link href="/dashboard/crm/inventory/products/new">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add product
            </Button>
          </Link>
        }
      />

      <Card className="mb-6">
        <CardBody>
          <form
            className="grid gap-3 md:grid-cols-2 xl:grid-cols-5"
            onSubmit={(event) => {
              event.preventDefault();
              setSearch(searchInput.trim());
              setPage(1);
            }}
          >
            <div className="xl:col-span-2">
              <Input
                placeholder="Search by name or SKU…"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
              />
            </div>
            <SearchableSelect
              value={type}
              onChange={(value) => {
                setType(value);
                setPage(1);
              }}
              options={typeOptions}
            />
            <SearchableSelect
              value={categoryId}
              onChange={(value) => {
                setCategoryId(value);
                setPage(1);
              }}
              options={categoryOptions}
            />
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={lowStock}
                onChange={(event) => {
                  setLowStock(event.target.checked);
                  setPage(1);
                }}
                className="rounded border-slate-300"
              />
              Low stock only
            </label>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardBody className="p-0">
          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Product</Th>
                <Th>Type</Th>
                <Th>Category</Th>
                <Th>Price</Th>
                <Th>Stock</Th>
                <Th>Status</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={8} message="Loading products…" />
              ) : (data?.data.length ?? 0) === 0 ? (
                <EmptyRow colSpan={8} message="No products yet" />
              ) : (
                data?.data.map((product, index) => (
                  <tr key={product.id}>
                    <SerialTd index={index} page={page} limit={limit} />
                    <Td>
                      <Link
                        href={`/dashboard/crm/inventory/products/${product.id}`}
                        className="font-medium text-brand-600 hover:text-brand-700"
                      >
                        {product.name}
                      </Link>
                      <p className="text-xs text-slate-500">{product.sku}</p>
                    </Td>
                    <Td>{TYPE_LABELS[product.type] ?? product.type}</Td>
                    <Td>{product.categoryName ?? '—'}</Td>
                    <Td>
                      <CurrencyDisplay value={product.price} />
                    </Td>
                    <Td>
                      {product.trackInventory
                        ? `${product.quantityOnHand} ${product.unit}`
                        : 'Not tracked'}
                    </Td>
                    <Td>
                      <Badge tone={STOCK_TONES[product.stockStatus] ?? 'gray'}>
                        {product.stockStatus.replace('_', ' ')}
                      </Badge>
                    </Td>
                    <Td>
                      <Link
                        href={`/dashboard/crm/inventory/products/${product.id}`}
                      >
                        <Button variant="ghost" size="sm">
                          <Eye className="h-4 w-4" />
                        </Button>
                      </Link>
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

export default function CrmProductsRoute() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        </div>
      }
    >
      <CrmProductsPage />
    </Suspense>
  );
}
