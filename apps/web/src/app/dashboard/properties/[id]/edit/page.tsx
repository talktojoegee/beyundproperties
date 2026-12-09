'use client';

import { PROPERTY_COUNTRY_OPTIONS } from '../../../../../lib/property-constants';
import {
  useNextPropertyCode,
  useProperty,
  usePropertyStatusOptions,
  useUpdateProperty,
  useUploadPropertyImages,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { PageHeader } from '@saas/navigation';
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
import Image from 'next/image';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  optionalAiNumber,
  PropertyDescriptionAiButton,
} from '../../../../../components/properties/property-description-ai-button';
import { PropertyAmenitiesSection } from '../../../../../components/properties/property-amenities-section';
import { PropertyImagesCard } from '../../../../../components/properties/property-image-gallery';
import { PropertyImageWatermark } from '../../../../../components/properties/property-image-watermark';
import { PropertyKindCategoryFields } from '../../../../../components/properties/property-kind-category-fields';
import { PropertyEstateField } from '../../../../../components/properties/property-estate-field';
import {
  propertyHref,
  resolveApiAssetUrl,
} from '../../../../../lib/property-utils';
import { useCanonicalPropertyUrl } from '../../../../../lib/use-canonical-property-url';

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

export default function EditPropertyPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const { data: property, isLoading } = useProperty(params.id);
  useCanonicalPropertyUrl(property);
  const { data: nextCode } = useNextPropertyCode(
    Boolean(property && !property.propertyCode),
  );
  const updateProperty = useUpdateProperty();
  const uploadImages = useUploadPropertyImages();
  const { data: tenantStatuses } = usePropertyStatusOptions();
  const [error, setError] = useState<string | null>(null);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [amenities, setAmenities] = useState<string[]>([]);

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(createPropertySchema),
    shouldUnregister: false,
  });

  useEffect(() => {
    if (!property) {
      return;
    }

    reset({
      propertyCode: property.propertyCode ?? '',
      name: property.name,
      description: property.description ?? '',
      kind: property.kind ?? undefined,
      category: property.category ?? undefined,
      estateId: property.estateId ?? undefined,
      addressLine1: property.addressLine1 ?? '',
      addressLine2: property.addressLine2 ?? '',
      city: property.city ?? '',
      state: property.state ?? '',
      postalCode: property.postalCode ?? '',
      country: property.country,
      listingPrice: property.listingPrice
        ? Number(property.listingPrice)
        : undefined,
      rentalPrice: property.rentalPrice
        ? Number(property.rentalPrice)
        : undefined,
      bedrooms: property.bedrooms ?? undefined,
      bathrooms: property.bathrooms ? Number(property.bathrooms) : undefined,
      areaSqft: property.areaSqft ? Number(property.areaSqft) : undefined,
      yearBuilt: property.yearBuilt ?? undefined,
      status: property.status,
    });
    setAmenities(property.amenities ?? []);
  }, [property, reset]);

  useEffect(() => {
    if (!property?.propertyCode && nextCode?.propertyCode) {
      setValue('propertyCode', nextCode.propertyCode);
    }
  }, [property?.propertyCode, nextCode?.propertyCode, setValue]);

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
  const statusSelectOptions = useMemo(
    () =>
      (tenantStatuses ?? []).map((status) => ({
        value: status.slug,
        label: status.label,
      })),
    [tenantStatuses],
  );

  const busy =
    isSubmitting || updateProperty.isPending || uploadImages.isPending;

  async function onSubmit(data: CreatePropertyInput) {
    if (!property) {
      return;
    }

    setError(null);
    try {
      await updateProperty.mutateAsync({
        id: property.id,
        input: {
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
        },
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
        err instanceof ApiError ? err.message : 'Failed to update property.',
      );
    }
  }

  if (isLoading || !property) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        <p className="mt-3 text-sm text-slate-500">Loading property...</p>
      </div>
    );
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <PageHeader
          title="Edit Property"
          description={`Update details for ${property.name}`}
        />
        <Link href={propertyHref(property)}>
          <Button type="button" variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
        </Link>
      </div>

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
                  disabled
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
                      placeholder="Describe the property — features, condition, neighborhood highlights…"
                      disabled={busy}
                      error={errors.description?.message}
                      toolbarEnd={
                        <PropertyDescriptionAiButton
                          facts={{
                            purpose: 'property',
                            title: titleValue,
                            kind: kindValue,
                            category: categoryValue,
                            estate: property.estateName ?? undefined,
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
                          existingImageUrls={property.images.map((image) =>
                            resolveApiAssetUrl(image.url),
                          )}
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
                <Input
                  label="Address *"
                  disabled={busy}
                  {...register('addressLine1')}
                />
                <div className="grid gap-4 sm:grid-cols-3">
                  <Input label="City *" disabled={busy} {...register('city')} />
                  <Input label="State" disabled={busy} {...register('state')} />
                  <Input
                    label="Zip Code"
                    disabled={busy}
                    {...register('postalCode')}
                  />
                </div>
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
                    disabled={busy}
                    {...register('listingPrice', {
                      setValueAs: numberOrUndefined,
                    })}
                  />
                  <Input
                    label="Rental Price (₦/month)"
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
                    disabled={busy}
                    {...register('bedrooms', { setValueAs: numberOrUndefined })}
                  />
                  <Input
                    label="Bathrooms"
                    type="number"
                    step="0.5"
                    disabled={busy}
                    {...register('bathrooms', {
                      setValueAs: numberOrUndefined,
                    })}
                  />
                  <Input
                    label="Area (sqft)"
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
                <div className="space-y-1.5">
                  <Label>Status</Label>
                  <Controller
                    name="status"
                    control={control}
                    render={({ field }) => (
                      <SearchableSelect
                        options={statusSelectOptions}
                        value={field.value ?? property.status}
                        onChange={field.onChange}
                        name="status"
                        label="Status"
                        disabled={busy}
                      />
                    )}
                  />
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

          <div className="space-y-6">
            {property.images.length > 0 && (
              <Card>
                <CardHeader title="Current images" />
                <CardBody>
                  <div className="grid grid-cols-2 gap-2">
                    {property.images.map((image) => (
                      <div
                        key={image.id}
                        className="relative aspect-square overflow-hidden rounded-lg border border-slate-200"
                      >
                        <Image
                          src={resolveApiAssetUrl(image.url)}
                          alt={image.fileName}
                          fill
                          unoptimized
                          className="object-cover"
                        />
                        <PropertyImageWatermark size="sm" />
                      </div>
                    ))}
                  </div>
                </CardBody>
              </Card>
            )}

            <Card>
              <CardBody>
                <PropertyImagesCard
                  files={imageFiles}
                  onChange={setImageFiles}
                  disabled={busy}
                />
              </CardBody>
            </Card>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div className="flex gap-2">
          <Link href={propertyHref(property)}>
            <Button type="button" variant="outline" disabled={busy}>
              Cancel
            </Button>
          </Link>
          <Button type="submit" loading={busy}>
            <Check className="h-4 w-4" />
            Save changes
          </Button>
        </div>
      </form>
    </>
  );
}
