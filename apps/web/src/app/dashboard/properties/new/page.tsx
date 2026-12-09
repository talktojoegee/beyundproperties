'use client';

import { PROPERTY_COUNTRY_OPTIONS } from '../../../../lib/property-constants';
import {
  useNextPropertyCode,
  useCreateProperty,
  usePropertyStatusOptions,
  useUploadPropertyImages,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { CreatePropertyInput, createPropertySchema } from '@saas/validation';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  Input,
  Label,
  RichTextEditor,
  SearchableSelect,
} from '@saas/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Check, Info, MapPin, Tag } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  optionalAiNumber,
  PropertyDescriptionAiButton,
} from '../../../../components/properties/property-description-ai-button';
import { PropertyAmenitiesSection } from '../../../../components/properties/property-amenities-section';
import { PropertyImagesCard } from '../../../../components/properties/property-image-gallery';
import { PropertyKindCategoryFields } from '../../../../components/properties/property-kind-category-fields';
import { PropertyEstateField } from '../../../../components/properties/property-estate-field';
import { propertyHref } from '../../../../lib/property-utils';
import { PropertiesAddonGate } from '../../../../components/properties/properties-addon-gate';

function emptyToUndefined(value: string) {
  return value.trim() === '' ? undefined : value;
}

function numberOrUndefined(value: unknown) {
  if (value === '' || value === null || value === undefined) {
    return undefined;
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : undefined;
  }
  const trimmed = String(value).trim();
  if (!trimmed) {
    return undefined;
  }
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export default function NewPropertyPage() {
  const router = useRouter();
  const createProperty = useCreateProperty();
  const uploadImages = useUploadPropertyImages();
  const { data: nextCode } = useNextPropertyCode();
  const { data: tenantStatuses } = usePropertyStatusOptions();
  const [error, setError] = useState<string | null>(null);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [amenities, setAmenities] = useState<string[]>([]);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(createPropertySchema),
    shouldUnregister: false,
    defaultValues: {
      country: 'NG',
      status: 'active',
      propertyCode: '',
      name: '',
      description: '',
      kind: undefined,
      category: undefined,
      estateId: undefined,
      addressLine1: '',
      addressLine2: '',
      city: '',
      state: '',
      postalCode: '',
      listingPrice: undefined,
      rentalPrice: undefined,
      bedrooms: undefined,
      bathrooms: undefined,
      areaSqft: undefined,
      yearBuilt: new Date().getFullYear(),
    },
  });

  useEffect(() => {
    if (nextCode?.propertyCode) {
      setValue('propertyCode', nextCode.propertyCode);
    }
  }, [nextCode?.propertyCode, setValue]);

  const statusSelectOptions = useMemo(
    () =>
      (tenantStatuses ?? []).map((status) => ({
        value: status.slug,
        label: status.label,
      })),
    [tenantStatuses],
  );

  useEffect(() => {
    const defaultStatus = tenantStatuses?.find((status) => status.isDefault);
    if (defaultStatus) {
      setValue('status', defaultStatus.slug);
    }
  }, [tenantStatuses, setValue]);

  const titleValue = watch('name');
  const kindValue = watch('kind');
  const categoryValue = watch('category');
  const descriptionValue = watch('description');
  const addressValue = watch('addressLine1');
  const cityValue = watch('city');
  const stateValue = watch('state');
  const countryValue = watch('country');
  const bedroomsValue = watch('bedrooms');
  const bathroomsValue = watch('bathrooms');
  const areaValue = watch('areaSqft');
  const yearBuiltValue = watch('yearBuilt');
  const listingPriceValue = watch('listingPrice');
  const rentalPriceValue = watch('rentalPrice');
  const busy =
    isSubmitting || createProperty.isPending || uploadImages.isPending;

  async function onSubmit(data: CreatePropertyInput) {
    setError(null);
    try {
      const property = await createProperty.mutateAsync({
        ...data,
        propertyCode: data.propertyCode || undefined,
        kind: data.kind || undefined,
        category: data.category || undefined,
        estateId: data.estateId || undefined,
        description: data.description || undefined,
        addressLine1: data.addressLine1 || undefined,
        addressLine2: data.addressLine2 || undefined,
        city: data.city || undefined,
        state: data.state || undefined,
        postalCode: data.postalCode || undefined,
        amenities,
      });

      if (imageFiles.length > 0) {
        await uploadImages.mutateAsync({
          propertyId: property.id,
          files: imageFiles,
        });
      }

      router.push(propertyHref(property));
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Failed to create property.',
      );
    }
  }

  return (
    <PropertiesAddonGate
      title="Create Property"
      description="Enter property details, amenities, and photos"
      action={
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Link href="/dashboard/properties/manage">
            <Button type="button" variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
          </Link>
          <span className="hidden sm:inline">Admin » Properties » Create</span>
        </div>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)]">
          <div className="space-y-6">
            <Card>
              <CardHeader
                title={
                  <span className="flex items-center gap-2">
                    <Info className="h-4 w-4 text-brand-600" />
                    Basic Information
                  </span>
                }
              />
              <CardBody className="space-y-4">
                <Input
                  label="Property Code"
                  readOnly
                  disabled={busy}
                  error={errors.propertyCode?.message}
                  {...register('propertyCode')}
                />

                <PropertyKindCategoryFields
                  control={control}
                  errors={errors}
                  busy={busy}
                  setValue={setValue}
                />

                <PropertyEstateField
                  control={control}
                  errors={errors}
                  busy={busy}
                  setValue={setValue}
                />

                <Input
                  label="Title *"
                  placeholder="e.g., Luxury 3-Bedroom Apartment in Ikoyi"
                  disabled={busy}
                  error={errors.name?.message}
                  {...register('name')}
                />

                <Controller
                  name="description"
                  control={control}
                  render={({ field }) => (
                    <RichTextEditor
                      label="Description"
                      value={field.value ?? ''}
                      onChange={field.onChange}
                      placeholder="Provide a detailed description of the property, including special features and condition..."
                      disabled={busy}
                      error={errors.description?.message}
                      toolbarEnd={
                        <PropertyDescriptionAiButton
                          facts={{
                            purpose: 'property',
                            title: titleValue,
                            kind: kindValue,
                            category: categoryValue,
                            addressLine1: addressValue,
                            city: cityValue,
                            state: stateValue,
                            country: countryValue,
                            bedrooms: optionalAiNumber(bedroomsValue),
                            bathrooms: optionalAiNumber(bathroomsValue),
                            areaSqft: optionalAiNumber(areaValue),
                            yearBuilt: optionalAiNumber(yearBuiltValue),
                            listingPrice: optionalAiNumber(listingPriceValue),
                            rentalPrice: optionalAiNumber(rentalPriceValue),
                            amenities,
                          }}
                          files={imageFiles}
                          currentDescription={descriptionValue}
                          disabled={busy}
                          onGenerated={field.onChange}
                        />
                      }
                    />
                  )}
                />
              </CardBody>
            </Card>

            <Card>
              <CardHeader
                title={
                  <span className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-brand-600" />
                    Location
                  </span>
                }
              />
              <CardBody className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <Input
                      label="Address *"
                      placeholder="e.g., Plot 123, Banana Island Road"
                      disabled={busy}
                      error={errors.addressLine1?.message}
                      {...register('addressLine1')}
                    />
                  </div>
                  <Input
                    label="City *"
                    placeholder="e.g., Lagos"
                    disabled={busy}
                    error={errors.city?.message}
                    {...register('city')}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <Input
                    label="State"
                    placeholder="e.g., Lagos"
                    disabled={busy}
                    {...register('state')}
                  />
                  <div className="space-y-1.5">
                    <Label>Country</Label>
                    <Controller
                      name="country"
                      control={control}
                      render={({ field }) => (
                        <SearchableSelect
                          options={[...PROPERTY_COUNTRY_OPTIONS]}
                          value={field.value}
                          onChange={field.onChange}
                          name="country"
                          label="Country"
                          disabled={busy}
                        />
                      )}
                    />
                  </div>
                  <Input
                    label="Zip Code"
                    placeholder="Optional"
                    disabled={busy}
                    {...register('postalCode')}
                  />
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardHeader
                title={
                  <span className="flex items-center gap-2">
                    <Tag className="h-4 w-4 text-brand-600" />
                    Property Details
                  </span>
                }
              />
              <CardBody className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Listing Price (₦)"
                    placeholder="e.g., 50000000"
                    disabled={busy}
                    {...register('listingPrice', {
                      setValueAs: numberOrUndefined,
                    })}
                  />
                  <Input
                    label="Rental Price (₦/month)"
                    placeholder="e.g., 500000"
                    disabled={busy}
                    {...register('rentalPrice', {
                      setValueAs: numberOrUndefined,
                    })}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <Input
                    label="Bedrooms"
                    type="number"
                    min={0}
                    disabled={busy}
                    {...register('bedrooms', { setValueAs: numberOrUndefined })}
                  />
                  <Input
                    label="Bathrooms"
                    type="number"
                    min={0}
                    step="0.5"
                    disabled={busy}
                    {...register('bathrooms', {
                      setValueAs: numberOrUndefined,
                    })}
                  />
                  <Input
                    label="Area (sqft)"
                    placeholder="e.g., 2500"
                    disabled={busy}
                    {...register('areaSqft', { setValueAs: numberOrUndefined })}
                  />
                  <Input
                    label="Year Built"
                    type="number"
                    disabled={busy}
                    {...register('yearBuilt', {
                      setValueAs: numberOrUndefined,
                    })}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Status</Label>
                    <Controller
                      name="status"
                      control={control}
                      render={({ field }) => (
                        <SearchableSelect
                          options={statusSelectOptions}
                          value={field.value ?? 'active'}
                          onChange={field.onChange}
                          name="status"
                          label="Status"
                          disabled={busy}
                        />
                      )}
                    />
                  </div>
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardBody>
                <PropertyAmenitiesSection
                  value={amenities}
                  onChange={setAmenities}
                  disabled={busy}
                />
              </CardBody>
            </Card>
          </div>

          <Card className="h-fit xl:sticky xl:top-6">
            <CardBody>
              <PropertyImagesCard
                files={imageFiles}
                onChange={setImageFiles}
                disabled={busy}
              />
            </CardBody>
          </Card>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
            {error}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard/properties/manage">
            <Button type="button" variant="outline" disabled={busy}>
              Cancel
            </Button>
          </Link>
          <Button type="submit" loading={busy}>
            <Check className="h-4 w-4" />
            Create Property
          </Button>
        </div>
      </form>
    </PropertiesAddonGate>
  );
}
