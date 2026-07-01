'use client';

import { CRM_PRODUCT_TYPES, MAX_CRM_PRODUCT_IMAGES } from '@saas/constants';
import {
  useCreateCrmProduct,
  useCrmProductCategories,
  useUploadCrmProductDownload,
  useUploadCrmProductImages,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { CrmProductDto } from '@saas/types';
import {
  Button,
  Input,
  Label,
  RichTextEditor,
  SearchableSelect,
} from '@saas/ui';
import {
  CreateCrmProductInput,
  createCrmProductSchema,
} from '@saas/validation';
import { zodResolver } from '@hookform/resolvers/zod';
import { FileDown, ImagePlus, Upload, X } from 'lucide-react';
import Image from 'next/image';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';

export interface CrmProductFormProps {
  onSuccess: (product: CrmProductDto) => void;
  onCancel?: () => void;
  variant?: 'page' | 'modal';
}

export function CrmProductForm({
  onSuccess,
  onCancel,
  variant = 'page',
}: CrmProductFormProps) {
  const [error, setError] = useState<string | null>(null);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [downloadFile, setDownloadFile] = useState<File | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const createProduct = useCreateCrmProduct();
  const uploadImages = useUploadCrmProductImages();
  const uploadDownload = useUploadCrmProductDownload();
  const { data: categories } = useCrmProductCategories({ page: 1, limit: 100 });

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    control,
    formState: { errors, isSubmitting },
  } = useForm<CreateCrmProductInput>({
    resolver: zodResolver(createCrmProductSchema),
    defaultValues: {
      type: 'physical',
      unit: 'pcs',
      trackInventory: true,
      isActive: true,
      price: 0,
      costPrice: 0,
      quantityOnHand: 0,
    },
  });

  const productType = watch('type');
  const trackInventory = watch('trackInventory');
  const busy =
    isSubmitting ||
    createProduct.isPending ||
    uploadImages.isPending ||
    uploadDownload.isPending;

  const typeOptions = useMemo(
    () =>
      CRM_PRODUCT_TYPES.map((item) => ({
        value: item.value,
        label: item.label,
      })),
    [],
  );

  const categoryOptions = useMemo(
    () => [
      { value: '', label: 'No category' },
      ...(categories?.data ?? []).map((category) => ({
        value: category.id,
        label: category.name,
      })),
    ],
    [categories?.data],
  );

  const imagePreviews = useMemo(
    () =>
      imageFiles.map((file) => ({
        file,
        url: URL.createObjectURL(file),
      })),
    [imageFiles],
  );

  const addImageFiles = useCallback(
    (incoming: FileList | File[]) => {
      const next = [...imageFiles];
      for (const file of Array.from(incoming)) {
        if (!file.type.startsWith('image/')) {
          continue;
        }
        if (next.length >= MAX_CRM_PRODUCT_IMAGES) {
          break;
        }
        next.push(file);
      }
      setImageFiles(next);
    },
    [imageFiles],
  );

  async function onSubmit(values: CreateCrmProductInput) {
    setError(null);
    const isPhysical = values.type === 'physical';
    const isVirtual = values.type === 'virtual';

    try {
      const product = await createProduct.mutateAsync({
        ...values,
        categoryId: values.categoryId || undefined,
        description: values.description || undefined,
        downloadUrl: isVirtual ? values.downloadUrl || undefined : undefined,
        trackInventory: isPhysical ? values.trackInventory : false,
        quantityOnHand: isPhysical ? values.quantityOnHand : 0,
        lowStockThreshold: isPhysical ? values.lowStockThreshold : null,
        reorderPoint: isPhysical ? values.reorderPoint : null,
        reorderQuantity: isPhysical ? values.reorderQuantity : null,
      });

      if (isPhysical && imageFiles.length > 0) {
        await uploadImages.mutateAsync({
          productId: product.id,
          files: imageFiles,
        });
      }

      if (isVirtual && downloadFile) {
        await uploadDownload.mutateAsync({
          productId: product.id,
          file: downloadFile,
        });
      }

      onSuccess(product);
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : 'Failed to create product',
      );
    }
  }

  const gridClass =
    variant === 'modal' ? 'grid gap-4' : 'grid gap-4 md:grid-cols-2';

  return (
    <form className={gridClass} onSubmit={handleSubmit(onSubmit)}>
      <div>
        <Label htmlFor="sku">SKU</Label>
        <Input
          id="sku"
          placeholder="PRD-001"
          disabled={busy}
          {...register('sku')}
        />
        {errors.sku ? (
          <p className="mt-1 text-sm text-red-600">{errors.sku.message}</p>
        ) : null}
      </div>
      <div>
        <Label htmlFor="name">Name</Label>
        <Input
          id="name"
          placeholder="Product name"
          disabled={busy}
          {...register('name')}
        />
        {errors.name ? (
          <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
        ) : null}
      </div>

      <div className={variant === 'modal' ? '' : 'md:col-span-2'}>
        <Controller
          name="description"
          control={control}
          render={({ field }) => (
            <RichTextEditor
              label="Description"
              value={field.value ?? ''}
              onChange={field.onChange}
              placeholder="Optional description"
              disabled={busy}
              error={errors.description?.message}
            />
          )}
        />
      </div>

      <div>
        <Label>Type</Label>
        <SearchableSelect
          value={productType ?? 'physical'}
          onChange={(value) => {
            setValue('type', value as CreateCrmProductInput['type']);
            if (value !== 'physical') {
              setValue('trackInventory', false);
              setImageFiles([]);
            }
            if (value !== 'virtual') {
              setDownloadFile(null);
              setValue('downloadUrl', undefined);
            }
          }}
          options={typeOptions}
          disabled={busy}
        />
      </div>
      <div>
        <Label>Category</Label>
        <SearchableSelect
          value={watch('categoryId') ?? ''}
          onChange={(value) => setValue('categoryId', value || undefined)}
          options={categoryOptions}
          disabled={busy}
        />
      </div>

      <div>
        <Label htmlFor="unit">Unit</Label>
        <Input
          id="unit"
          placeholder="pcs, hrs, license"
          disabled={busy}
          {...register('unit')}
        />
      </div>
      <div>
        <Label htmlFor="price">Price (₦)</Label>
        <Input
          id="price"
          type="number"
          step="0.01"
          disabled={busy}
          {...register('price')}
        />
      </div>
      <div>
        <Label htmlFor="costPrice">Cost price (₦)</Label>
        <Input
          id="costPrice"
          type="number"
          step="0.01"
          disabled={busy}
          {...register('costPrice')}
        />
      </div>

      {productType === 'physical' ? (
        <>
          <div className={variant === 'modal' ? '' : 'md:col-span-2'}>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={trackInventory ?? true}
                disabled={busy}
                onChange={(event) =>
                  setValue('trackInventory', event.target.checked)
                }
                className="rounded border-slate-300"
              />
              Track inventory for this product
            </label>
          </div>

          {trackInventory ? (
            <>
              <div>
                <Label htmlFor="quantityOnHand">Quantity on hand</Label>
                <Input
                  id="quantityOnHand"
                  type="number"
                  step="0.01"
                  disabled={busy}
                  {...register('quantityOnHand')}
                />
              </div>
              <div>
                <Label htmlFor="lowStockThreshold">Low stock threshold</Label>
                <Input
                  id="lowStockThreshold"
                  type="number"
                  step="0.01"
                  disabled={busy}
                  {...register('lowStockThreshold')}
                />
              </div>
              <div>
                <Label htmlFor="reorderPoint">Reorder point</Label>
                <Input
                  id="reorderPoint"
                  type="number"
                  step="0.01"
                  disabled={busy}
                  {...register('reorderPoint')}
                />
              </div>
              <div>
                <Label htmlFor="reorderQuantity">Reorder quantity</Label>
                <Input
                  id="reorderQuantity"
                  type="number"
                  step="0.01"
                  disabled={busy}
                  {...register('reorderQuantity')}
                />
              </div>
            </>
          ) : null}

          <div className={variant === 'modal' ? '' : 'md:col-span-2'}>
            <Label>Product images</Label>
            <p className="mb-2 text-xs text-slate-500">
              Up to {MAX_CRM_PRODUCT_IMAGES} images, 5MB each
            </p>
            <div
              role="button"
              tabIndex={busy ? -1 : 0}
              onKeyDown={(event) => {
                if (!busy && (event.key === 'Enter' || event.key === ' ')) {
                  imageInputRef.current?.click();
                }
              }}
              onClick={() => !busy && imageInputRef.current?.click()}
              className="flex min-h-[120px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/50 px-4 py-6 text-center hover:border-brand-300 dark:border-slate-700 dark:bg-slate-800/30"
            >
              <Upload className="mb-2 h-6 w-6 text-slate-400" />
              <p className="text-sm text-slate-600">Click to add images</p>
              <p className="mt-1 text-xs text-slate-500">
                {imageFiles.length} / {MAX_CRM_PRODUCT_IMAGES} selected
              </p>
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                disabled={busy}
                onChange={(event) => {
                  if (event.target.files?.length) {
                    addImageFiles(event.target.files);
                    event.target.value = '';
                  }
                }}
              />
            </div>
            {imagePreviews.length > 0 ? (
              <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
                {imagePreviews.map((preview, index) => (
                  <div
                    key={`${preview.file.name}-${index}`}
                    className="group relative aspect-square overflow-hidden rounded-lg border border-slate-200"
                  >
                    <Image
                      src={preview.url}
                      alt={preview.file.name}
                      fill
                      unoptimized
                      className="object-cover"
                      onLoad={() => URL.revokeObjectURL(preview.url)}
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        setImageFiles((current) =>
                          current.filter((_, i) => i !== index),
                        )
                      }
                      className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white opacity-0 transition group-hover:opacity-100"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </>
      ) : null}

      {productType === 'virtual' ? (
        <>
          <div className={variant === 'modal' ? '' : 'md:col-span-2'}>
            <Label htmlFor="downloadUrl">Download URL</Label>
            <Input
              id="downloadUrl"
              type="url"
              placeholder="https://example.com/download"
              disabled={busy}
              {...register('downloadUrl')}
            />
            {errors.downloadUrl ? (
              <p className="mt-1 text-sm text-red-600">
                {errors.downloadUrl.message}
              </p>
            ) : null}
          </div>
          <div className={variant === 'modal' ? '' : 'md:col-span-2'}>
            <Label>Download file</Label>
            <p className="mb-2 text-xs text-slate-500">
              Optional file upload (PDF, ZIP, images — max 25MB)
            </p>
            {downloadFile ? (
              <div className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2">
                <span className="flex items-center gap-2 text-sm text-slate-700">
                  <FileDown className="h-4 w-4" />
                  {downloadFile.name}
                </span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setDownloadFile(null)}
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-200 px-4 py-3 text-sm text-slate-600 hover:border-brand-300">
                <ImagePlus className="h-4 w-4" />
                Choose file
                <input
                  type="file"
                  className="hidden"
                  disabled={busy}
                  accept="image/*,.pdf,.zip,application/pdf,application/zip"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) {
                      setDownloadFile(file);
                    }
                    event.target.value = '';
                  }}
                />
              </label>
            )}
          </div>
        </>
      ) : null}

      <div className={variant === 'modal' ? '' : 'md:col-span-2'}>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            defaultChecked
            disabled={busy}
            onChange={(event) => setValue('isActive', event.target.checked)}
            className="rounded border-slate-300"
          />
          Active product
        </label>
      </div>

      {error ? (
        <p
          className={`text-sm text-red-600 ${variant === 'modal' ? '' : 'md:col-span-2'}`}
        >
          {error}
        </p>
      ) : null}

      <div
        className={`flex gap-2 ${variant === 'modal' ? 'pt-2' : 'md:col-span-2'}`}
      >
        <Button type="submit" disabled={busy}>
          {busy ? 'Saving…' : 'Create product'}
        </Button>
        {onCancel ? (
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={onCancel}
          >
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  );
}
