'use client';

import { CRM_PRODUCT_TYPES, CRM_STOCK_MOVEMENT_TYPES } from '@saas/constants';
import {
  useCreateCrmStockMovement,
  useCrmLocations,
  useCrmProduct,
  useCrmStockMovements,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { PageHeader } from '@saas/navigation';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CurrencyDisplay,
  Dialog,
  EmptyRow,
  Input,
  Label,
  RichTextContent,
  SearchableSelect,
  Table,
  Td,
  Th,
  Textarea,
} from '@saas/ui';
import {
  CreateCrmStockMovementInput,
  createCrmStockMovementSchema,
} from '@saas/validation';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRightLeft, Download, ExternalLink, Package } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { resolveApiAssetUrl } from '../../../../../../lib/property-utils';

const STOCK_TONES: Record<string, 'green' | 'amber' | 'red' | 'gray'> = {
  in_stock: 'green',
  low_stock: 'amber',
  out_of_stock: 'red',
  not_tracked: 'gray',
};

const TYPE_LABELS = Object.fromEntries(
  CRM_PRODUCT_TYPES.map((item) => [item.value, item.label]),
);

function formatMovementLocation(movement: {
  locationName: string | null;
  fromLocationName: string | null;
  toLocationName: string | null;
}) {
  if (movement.fromLocationName && movement.toLocationName) {
    return `${movement.fromLocationName} → ${movement.toLocationName}`;
  }
  return movement.locationName ?? '—';
}

export default function CrmProductDetailPage() {
  const params = useParams<{ id: string }>();
  const productId = params.id;
  const [error, setError] = useState<string | null>(null);
  const [showMovementForm, setShowMovementForm] = useState(false);
  const [showTransferForm, setShowTransferForm] = useState(false);

  const { data: product, isLoading } = useCrmProduct(productId);
  const { data: movements } = useCrmStockMovements({
    productId,
    page: 1,
    limit: 10,
  });
  const { data: locations } = useCrmLocations({ page: 1, limit: 100 });
  const createMovement = useCreateCrmStockMovement();

  const isPhysical = product?.type === 'physical';
  const isVirtual = product?.type === 'virtual';
  const canManageStock = Boolean(isPhysical && product?.trackInventory);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { isSubmitting },
  } = useForm<CreateCrmStockMovementInput>({
    resolver: zodResolver(createCrmStockMovementSchema),
    defaultValues: { productId, type: 'purchase', quantity: 1 },
  });

  const {
    register: registerTransfer,
    handleSubmit: handleTransferSubmit,
    setValue: setTransferValue,
    watch: watchTransfer,
    reset: resetTransfer,
    formState: { isSubmitting: isTransferSubmitting },
  } = useForm<{
    productId: string;
    fromLocationId?: string;
    toLocationId?: string;
    quantity: number;
    reference?: string;
    notes?: string;
  }>({
    defaultValues: {
      productId,
      quantity: 1,
    },
  });

  useEffect(() => {
    setValue('productId', productId);
    setTransferValue('productId', productId);
  }, [productId, setValue, setTransferValue]);

  const movementTypeOptions = useMemo(
    () =>
      CRM_STOCK_MOVEMENT_TYPES.filter(
        (item) => !['transfer_in', 'transfer_out'].includes(item.value),
      ).map((item) => ({
        value: item.value,
        label: item.label,
      })),
    [],
  );

  const locationOptions = useMemo(
    () =>
      (locations?.data ?? []).map((location) => ({
        value: location.id,
        label: location.isDefault
          ? `${location.name} (default)`
          : location.name,
      })),
    [locations?.data],
  );

  const sortedImages = useMemo(
    () =>
      [...(product?.images ?? [])].sort((a, b) => a.sortOrder - b.sortOrder),
    [product?.images],
  );

  async function onSubmitMovement(values: CreateCrmStockMovementInput) {
    setError(null);
    try {
      await createMovement.mutateAsync(values);
      reset({ productId, type: 'purchase', quantity: 1 });
      setShowMovementForm(false);
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : 'Failed to record movement',
      );
    }
  }

  async function onSubmitTransfer(values: {
    productId: string;
    fromLocationId?: string;
    toLocationId?: string;
    quantity: number;
    reference?: string;
    notes?: string;
  }) {
    setError(null);
    if (!values.fromLocationId || !values.toLocationId) {
      setError('Select both source and destination locations');
      return;
    }
    if (values.fromLocationId === values.toLocationId) {
      setError('Source and destination locations must differ');
      return;
    }

    try {
      await createMovement.mutateAsync({
        ...values,
        productId,
        type: 'transfer_out',
      });
      resetTransfer({
        productId,
        quantity: 1,
      });
      setShowTransferForm(false);
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : 'Failed to transfer stock',
      );
    }
  }

  if (isLoading) {
    return <p className="text-slate-500">Loading product…</p>;
  }

  if (!product) {
    return <p className="text-slate-500">Product not found.</p>;
  }

  return (
    <>
      <PageHeader
        title={product.name}
        description={`SKU ${product.sku} · ${TYPE_LABELS[product.type] ?? product.type}`}
        action={
          canManageStock ? (
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setShowTransferForm(true);
                  setShowMovementForm(false);
                }}
              >
                <ArrowRightLeft className="mr-2 h-4 w-4" />
                Transfer stock
              </Button>
              <Button
                onClick={() => {
                  setShowMovementForm((current) => !current);
                  setShowTransferForm(false);
                }}
              >
                <Package className="mr-2 h-4 w-4" />
                Record movement
              </Button>
            </div>
          ) : null
        }
      />

      <div className="mb-6 grid gap-4 md:grid-cols-4">
        <Card>
          <CardBody>
            <p className="text-sm text-slate-500">Price</p>
            <p className="mt-1 text-xl font-semibold">
              <CurrencyDisplay value={product.price} />
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <p className="text-sm text-slate-500">Cost</p>
            <p className="mt-1 text-xl font-semibold">
              <CurrencyDisplay value={product.costPrice} />
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <p className="text-sm text-slate-500">On hand</p>
            <p className="mt-1 text-xl font-semibold">
              {product.trackInventory
                ? `${product.quantityOnHand} ${product.unit}`
                : 'Not tracked'}
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <p className="text-sm text-slate-500">Stock status</p>
            <div className="mt-2">
              <Badge tone={STOCK_TONES[product.stockStatus] ?? 'gray'}>
                {product.stockStatus.replace('_', ' ')}
              </Badge>
            </div>
          </CardBody>
        </Card>
      </div>

      {isPhysical && sortedImages.length > 0 ? (
        <Card className="mb-6">
          <CardBody>
            <p className="mb-4 text-sm font-medium text-slate-500">Photos</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
              {sortedImages.map((image) => (
                <div
                  key={image.id}
                  className="relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900"
                >
                  <Image
                    src={resolveApiAssetUrl(image.url)}
                    alt={`${product.name} photo`}
                    fill
                    className="object-cover"
                    unoptimized
                  />
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      ) : null}

      {isVirtual && (product.downloadUrl || product.downloadFileUrl) ? (
        <Card className="mb-6">
          <CardBody>
            <p className="mb-3 text-sm font-medium text-slate-500">Download</p>
            <div className="flex flex-col gap-3">
              {product.downloadUrl ? (
                <a
                  href={product.downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-brand-600 hover:text-brand-700"
                >
                  <ExternalLink className="h-4 w-4" />
                  {product.downloadUrl}
                </a>
              ) : null}
              {product.downloadFileUrl ? (
                <a
                  href={resolveApiAssetUrl(product.downloadFileUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Download className="h-4 w-4" />
                  Download product file
                </a>
              ) : null}
            </div>
          </CardBody>
        </Card>
      ) : null}

      {product.description ? (
        <Card className="mb-6">
          <CardBody>
            <p className="text-sm text-slate-500">Description</p>
            <RichTextContent html={product.description} className="mt-2" />
          </CardBody>
        </Card>
      ) : null}

      {showMovementForm && canManageStock ? (
        <Card className="mb-6">
          <CardBody>
            <h2 className="mb-4 text-lg font-semibold">
              Record stock movement
            </h2>
            <form
              className="grid gap-4 md:grid-cols-2"
              onSubmit={handleSubmit(onSubmitMovement)}
            >
              <div>
                <Label>Movement type</Label>
                <SearchableSelect
                  value={watch('type')}
                  onChange={(value) =>
                    setValue(
                      'type',
                      value as CreateCrmStockMovementInput['type'],
                    )
                  }
                  options={movementTypeOptions}
                />
              </div>
              <div>
                <Label>Location</Label>
                <SearchableSelect
                  value={watch('locationId') ?? ''}
                  onChange={(value) =>
                    setValue('locationId', value || undefined)
                  }
                  options={[
                    { value: '', label: 'Default location' },
                    ...locationOptions,
                  ]}
                  placeholder="Select location"
                />
              </div>
              <div>
                <Label htmlFor="quantity">Quantity</Label>
                <Input
                  id="quantity"
                  type="number"
                  step="0.01"
                  {...register('quantity')}
                />
              </div>
              <div>
                <Label htmlFor="reference">Reference</Label>
                <Input
                  id="reference"
                  placeholder="PO-1234"
                  {...register('reference')}
                />
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea id="notes" rows={2} {...register('notes')} />
              </div>
              {error ? (
                <p className="md:col-span-2 text-sm text-red-600">{error}</p>
              ) : null}
              <div className="md:col-span-2 flex gap-2">
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Saving…' : 'Save movement'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowMovementForm(false)}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      ) : null}

      <Dialog
        open={showTransferForm && canManageStock}
        onClose={() => setShowTransferForm(false)}
        title="Transfer stock"
        description="Move inventory from one location to another"
        size="lg"
      >
        <form
          className="grid gap-4"
          onSubmit={handleTransferSubmit(onSubmitTransfer)}
        >
          <div>
            <Label>From location</Label>
            <SearchableSelect
              value={watchTransfer('fromLocationId') ?? ''}
              onChange={(value) =>
                setTransferValue('fromLocationId', value || undefined)
              }
              options={[
                { value: '', label: 'Select source location' },
                ...locationOptions,
              ]}
              placeholder="Select source location"
            />
          </div>
          <div>
            <Label>To location</Label>
            <SearchableSelect
              value={watchTransfer('toLocationId') ?? ''}
              onChange={(value) =>
                setTransferValue('toLocationId', value || undefined)
              }
              options={[
                { value: '', label: 'Select destination location' },
                ...locationOptions,
              ]}
              placeholder="Select destination location"
            />
          </div>
          <div>
            <Label htmlFor="transfer-quantity">Quantity</Label>
            <Input
              id="transfer-quantity"
              type="number"
              step="0.01"
              {...registerTransfer('quantity')}
            />
          </div>
          <div>
            <Label htmlFor="transfer-reference">Reference</Label>
            <Input
              id="transfer-reference"
              placeholder="TRF-1234"
              {...registerTransfer('reference')}
            />
          </div>
          <div>
            <Label htmlFor="transfer-notes">Notes</Label>
            <Textarea
              id="transfer-notes"
              rows={2}
              {...registerTransfer('notes')}
            />
          </div>
          {error && showTransferForm ? (
            <p className="text-sm text-red-600">{error}</p>
          ) : null}
          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowTransferForm(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isTransferSubmitting}>
              {isTransferSubmitting ? 'Transferring…' : 'Transfer stock'}
            </Button>
          </div>
        </form>
      </Dialog>

      <Card>
        <CardBody>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Recent movements</h2>
            <Link href="/dashboard/crm/inventory/movements">
              <Button variant="ghost" size="sm">
                View all
              </Button>
            </Link>
          </div>
          <Table>
            <thead>
              <tr>
                <Th>Date</Th>
                <Th>Type</Th>
                <Th>Location</Th>
                <Th>Quantity</Th>
                <Th>Reference</Th>
                <Th>By</Th>
              </tr>
            </thead>
            <tbody>
              {(movements?.data.length ?? 0) === 0 ? (
                <EmptyRow colSpan={6} message="No movements yet" />
              ) : (
                movements?.data.map((movement) => (
                  <tr key={movement.id}>
                    <Td>{new Date(movement.createdAt).toLocaleString()}</Td>
                    <Td>{movement.type.replace(/_/g, ' ')}</Td>
                    <Td>{formatMovementLocation(movement)}</Td>
                    <Td>{movement.quantity}</Td>
                    <Td>{movement.reference ?? '—'}</Td>
                    <Td>{movement.createdByName ?? '—'}</Td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </CardBody>
      </Card>
    </>
  );
}
