'use client';

import {
  useCreatePropertyListing,
  useProperties,
  useProperty,
  usePublishPropertyListing,
} from '@saas/hooks';
import { PROPERTY_LISTING_TYPE_OPTIONS } from '@saas/constants';
import { ApiError } from '@saas/api-client';
import {
  createPropertyListingSchema,
  type CreatePropertyListingInput,
} from '@saas/validation';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  Checkbox,
  CurrencyInput,
  DatePicker,
  Input,
  Label,
  RichTextEditor,
  SearchableSelect,
} from '@saas/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Megaphone, Save, Upload } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  optionalAiNumber,
  PropertyDescriptionAiButton,
} from '../../../../../components/properties/property-description-ai-button';
import { PropertyListingPropertyPreview } from '../../../../../components/properties/property-listing-property-preview';
import { resolveApiAssetUrl } from '../../../../../lib/property-utils';
import { PropertyListingsAddonGate } from '../../../../../components/properties/property-listings-addon-gate';
import {
  getListingTypeLabel,
  getListingPriceFieldLabels,
} from '../../../../../lib/property-listing-utils';

function listingTitleSuggestion(
  propertyName: string,
  listingType: CreatePropertyListingInput['listingType'],
): string {
  return `${propertyName} — ${getListingTypeLabel(listingType)}`;
}

function expiresAtToIso(dateOnly: string): string {
  const date = new Date(`${dateOnly}T23:59:59`);
  return date.toISOString();
}

function CreatePropertyListingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedPropertyId = searchParams.get('propertyId') ?? '';
  const createListing = useCreatePropertyListing();
  const publishListing = usePublishPropertyListing();
  const { data: properties } = useProperties({ page: 1, limit: 100 });
  const [error, setError] = useState<string | null>(null);
  const [submitMode, setSubmitMode] = useState<'draft' | 'publish'>('draft');
  const lastSuggestedPropertyId = useRef<string | null>(null);

  const propertyOptions = useMemo(
    () =>
      (properties?.data ?? []).map((property) => ({
        value: property.id,
        label: property.propertyCode
          ? `${property.name} (${property.propertyCode})`
          : property.name,
      })),
    [properties?.data],
  );

  const listingTypeOptions = PROPERTY_LISTING_TYPE_OPTIONS.map((item) => ({
    value: item.value,
    label: item.label,
  }));

  const {
    control,
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreatePropertyListingInput>({
    resolver: zodResolver(createPropertyListingSchema),
    defaultValues: {
      propertyId: preselectedPropertyId || undefined,
      listingType: 'sale',
      currency: 'NGN',
      isFeatured: false,
      description: '',
    },
  });

  const propertyId = watch('propertyId');
  const listingType = watch('listingType');
  const listingTitle = watch('title');
  const listingDescription = watch('description');
  const expiresAtDate = watch('expiresAt');
  const formPrice = watch('price');
  const formRentalPrice = watch('rentalPrice');
  const priceFieldLabels = getListingPriceFieldLabels(listingType);

  const { data: selectedProperty, isLoading: propertyLoading } = useProperty(
    propertyId ?? '',
  );

  const busy =
    isSubmitting || createListing.isPending || publishListing.isPending;

  useEffect(() => {
    if (!propertyId) {
      lastSuggestedPropertyId.current = null;
      setValue('price', undefined);
      setValue('rentalPrice', undefined);
    }
  }, [propertyId, setValue]);

  useEffect(() => {
    if (!selectedProperty || !propertyId) {
      return;
    }

    const isNewSelection = lastSuggestedPropertyId.current !== propertyId;
    lastSuggestedPropertyId.current = propertyId;

    if (isNewSelection) {
      setValue(
        'title',
        listingTitleSuggestion(selectedProperty.name, listingType),
      );
      setValue('description', selectedProperty.description ?? '');
    }

    if (listingType === 'sale') {
      setValue(
        'price',
        selectedProperty.listingPrice
          ? Number(selectedProperty.listingPrice)
          : undefined,
      );
      if (isNewSelection) {
        setValue('rentalPrice', undefined);
      }
    } else if (listingType === 'rent') {
      setValue(
        'rentalPrice',
        selectedProperty.rentalPrice
          ? Number(selectedProperty.rentalPrice)
          : undefined,
      );
      if (isNewSelection) {
        setValue('price', undefined);
      }
    } else {
      const rental = selectedProperty.rentalPrice
        ? Number(selectedProperty.rentalPrice)
        : undefined;
      setValue('rentalPrice', rental);
      setValue(
        'price',
        !rental && selectedProperty.listingPrice
          ? Number(selectedProperty.listingPrice)
          : undefined,
      );
    }
  }, [selectedProperty, propertyId, listingType, setValue]);

  useEffect(() => {
    if (!selectedProperty || !propertyId) {
      return;
    }
    setValue(
      'title',
      listingTitleSuggestion(selectedProperty.name, listingType),
    );
  }, [listingType, selectedProperty, propertyId, setValue]);

  async function onSubmit(values: CreatePropertyListingInput) {
    setError(null);
    try {
      const listing = await createListing.mutateAsync({
        ...values,
        expiresAt: values.expiresAt
          ? expiresAtToIso(
              values.expiresAt.includes('T')
                ? values.expiresAt.slice(0, 10)
                : values.expiresAt,
            )
          : undefined,
      });

      if (submitMode === 'publish') {
        await publishListing.mutateAsync(listing.id);
      }

      router.push(`/dashboard/properties/listings/${listing.id}`);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Failed to create listing.',
      );
    }
  }

  return (
    <PropertyListingsAddonGate
      title="Create Listing"
      description="Turn a property into a marketing advertisement"
      action={
        <Link href="/dashboard/properties/listing">
          <Button type="button" variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
        </Link>
      }
    >
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="grid gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(300px,1fr)]"
      >
        <div className="space-y-6">
          <Card>
            <CardHeader
              title={
                <span className="flex items-center gap-2">
                  <Megaphone className="h-4 w-4 text-brand-600" />
                  Listing details
                </span>
              }
            />
            <CardBody className="space-y-4">
              <div>
                <Label htmlFor="propertyId">Property</Label>
                <SearchableSelect
                  options={propertyOptions}
                  value={propertyId ?? ''}
                  onChange={(value) =>
                    setValue('propertyId', value, { shouldValidate: true })
                  }
                  placeholder="Select property"
                />
                {errors.propertyId ? (
                  <p className="mt-1 text-sm text-rose-600">
                    {errors.propertyId.message}
                  </p>
                ) : null}
              </div>

              <div>
                <Label htmlFor="listingType">Listing type</Label>
                <SearchableSelect
                  options={listingTypeOptions}
                  value={listingType}
                  onChange={(value) =>
                    setValue(
                      'listingType',
                      value as CreatePropertyListingInput['listingType'],
                      { shouldValidate: true },
                    )
                  }
                  placeholder="Listing type"
                />
              </div>

              <div>
                <Label htmlFor="title">Advertisement title</Label>
                <Input
                  id="title"
                  {...register('title')}
                  placeholder="e.g. 3 Bed Luxury Apartment for Sale"
                />
                {errors.title ? (
                  <p className="mt-1 text-sm text-rose-600">
                    {errors.title.message}
                  </p>
                ) : null}
              </div>

              <div>
                <Label htmlFor="headline">Headline (optional)</Label>
                <Input
                  id="headline"
                  {...register('headline')}
                  placeholder="Short catchy headline"
                />
              </div>

              <Controller
                name="description"
                control={control}
                render={({ field }) => (
                  <RichTextEditor
                    label="Description"
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    placeholder="Marketing copy for this listing..."
                    disabled={busy}
                    error={errors.description?.message}
                    toolbarEnd={
                      <PropertyDescriptionAiButton
                        facts={{
                          purpose: 'listing',
                          title: listingTitle,
                          kind: selectedProperty?.kind ?? undefined,
                          category: selectedProperty?.category ?? undefined,
                          estate: selectedProperty?.estateName ?? undefined,
                          addressLine1:
                            selectedProperty?.addressLine1 ?? undefined,
                          city: selectedProperty?.city ?? undefined,
                          state: selectedProperty?.state ?? undefined,
                          country: selectedProperty?.country,
                          bedrooms: optionalAiNumber(
                            selectedProperty?.bedrooms,
                          ),
                          bathrooms: optionalAiNumber(
                            selectedProperty?.bathrooms,
                          ),
                          areaSqft: optionalAiNumber(
                            selectedProperty?.areaSqft,
                          ),
                          yearBuilt: optionalAiNumber(
                            selectedProperty?.yearBuilt,
                          ),
                          listingPrice: optionalAiNumber(
                            formPrice ?? selectedProperty?.listingPrice,
                          ),
                          rentalPrice: optionalAiNumber(
                            formRentalPrice ?? selectedProperty?.rentalPrice,
                          ),
                          amenities: selectedProperty?.amenities,
                        }}
                        existingImageUrls={selectedProperty?.images?.map(
                          (image) => resolveApiAssetUrl(image.url),
                        )}
                        currentDescription={listingDescription}
                        disabled={busy || propertyLoading}
                        onGenerated={field.onChange}
                      />
                    }
                  />
                )}
              />

              <div
                className={
                  priceFieldLabels.showSaleField &&
                  priceFieldLabels.showRentalField
                    ? 'grid gap-4 sm:grid-cols-2'
                    : 'max-w-sm'
                }
              >
                {priceFieldLabels.showSaleField ? (
                  <div>
                    <Label htmlFor="price">{priceFieldLabels.saleLabel}</Label>
                    <Controller
                      name="price"
                      control={control}
                      render={({ field }) => (
                        <CurrencyInput
                          id="price"
                          currencySymbol="₦"
                          placeholder="0"
                          disabled={busy}
                          value={field.value ?? ''}
                          onValueChange={(value) =>
                            field.onChange(value > 0 ? value : undefined)
                          }
                        />
                      )}
                    />
                    {priceFieldLabels.saleHint &&
                    selectedProperty?.listingPrice ? (
                      <p className="mt-1 text-xs text-slate-500">
                        {priceFieldLabels.saleHint}
                      </p>
                    ) : null}
                  </div>
                ) : null}
                {priceFieldLabels.showRentalField ? (
                  <div>
                    <Label htmlFor="rentalPrice">
                      {priceFieldLabels.rentalLabel}
                    </Label>
                    <Controller
                      name="rentalPrice"
                      control={control}
                      render={({ field }) => (
                        <CurrencyInput
                          id="rentalPrice"
                          currencySymbol="₦"
                          placeholder="0"
                          disabled={busy}
                          value={field.value ?? ''}
                          onValueChange={(value) =>
                            field.onChange(value > 0 ? value : undefined)
                          }
                        />
                      )}
                    />
                    {priceFieldLabels.rentalHint &&
                    selectedProperty?.rentalPrice ? (
                      <p className="mt-1 text-xs text-slate-500">
                        {priceFieldLabels.rentalHint}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="expiresAt">Expiry date (optional)</Label>
                  <DatePicker
                    id="expiresAt"
                    value={
                      expiresAtDate
                        ? expiresAtDate.includes('T')
                          ? expiresAtDate.slice(0, 10)
                          : expiresAtDate
                        : ''
                    }
                    onChange={(value) =>
                      setValue('expiresAt', value || undefined)
                    }
                    placeholder="Select expiry date"
                    min={new Date().toISOString().slice(0, 10)}
                    disabled={busy}
                  />
                </div>
                <div className="flex items-end pb-1">
                  <Controller
                    name="isFeatured"
                    control={control}
                    render={({ field }) => (
                      <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                        <Checkbox
                          checked={field.value ?? false}
                          onChange={(event) =>
                            field.onChange(event.target.checked)
                          }
                          disabled={busy}
                        />
                        Feature this listing
                      </label>
                    )}
                  />
                </div>
              </div>
            </CardBody>
          </Card>

          {error ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <Link href="/dashboard/properties/listing">
              <Button type="button" variant="outline" disabled={busy}>
                Cancel
              </Button>
            </Link>
            <Button
              type="submit"
              variant="outline"
              loading={busy && submitMode === 'draft'}
              disabled={busy}
              onClick={() => setSubmitMode('draft')}
            >
              <Save className="h-4 w-4" />
              Save as draft
            </Button>
            <Button
              type="submit"
              loading={busy && submitMode === 'publish'}
              disabled={busy}
              onClick={() => setSubmitMode('publish')}
            >
              <Upload className="h-4 w-4" />
              Publish now
            </Button>
          </div>
        </div>

        <PropertyListingPropertyPreview
          property={selectedProperty}
          isLoading={Boolean(propertyId) && propertyLoading}
          listingType={listingType}
          listingPrice={formPrice}
          listingRentalPrice={formRentalPrice}
        />
      </form>
    </PropertyListingsAddonGate>
  );
}

export default function CreatePropertyListingRoute() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        </div>
      }
    >
      <CreatePropertyListingPage />
    </Suspense>
  );
}
