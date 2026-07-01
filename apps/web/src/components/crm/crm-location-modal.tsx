'use client';

import { useUpdateCrmLocation } from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { CrmLocationDto } from '@saas/types';
import { Badge, Button, Input, Label } from '@saas/ui';
import {
  UpdateCrmLocationInput,
  updateCrmLocationSchema,
} from '@saas/validation';
import { zodResolver } from '@hookform/resolvers/zod';
import { Pencil } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';

export interface CrmLocationModalContentProps {
  location: CrmLocationDto;
  mode: 'view' | 'edit';
  onClose: () => void;
  onModeChange: (mode: 'view' | 'edit') => void;
  onUpdated: (location: CrmLocationDto) => void;
}

function formatAddress(location: CrmLocationDto) {
  return [
    location.addressLine1,
    location.addressLine2,
    location.city,
    location.state,
    location.postalCode,
    location.country,
  ]
    .filter(Boolean)
    .join(', ');
}

function DetailField({
  label,
  value,
}: {
  label: string;
  value: string | null | undefined;
}) {
  return (
    <div>
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">
        {value?.trim() ? value : '—'}
      </p>
    </div>
  );
}

function toFormValues(location: CrmLocationDto): UpdateCrmLocationInput {
  return {
    name: location.name,
    code: location.code ?? '',
    addressLine1: location.addressLine1 ?? '',
    addressLine2: location.addressLine2 ?? '',
    city: location.city ?? '',
    state: location.state ?? '',
    country: location.country ?? '',
    postalCode: location.postalCode ?? '',
    phone: location.phone ?? '',
    email: location.email ?? '',
    isActive: location.isActive,
    isDefault: location.isDefault,
  };
}

export function CrmLocationModalContent({
  location,
  mode,
  onClose,
  onModeChange,
  onUpdated,
}: CrmLocationModalContentProps) {
  const [error, setError] = useState<string | null>(null);
  const updateLocation = useUpdateCrmLocation();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<UpdateCrmLocationInput>({
    resolver: zodResolver(updateCrmLocationSchema),
    defaultValues: toFormValues(location),
  });

  useEffect(() => {
    reset(toFormValues(location));
    setError(null);
  }, [location, mode, reset]);

  async function onSubmit(values: UpdateCrmLocationInput) {
    setError(null);
    try {
      const updated = await updateLocation.mutateAsync({
        id: location.id,
        input: {
          ...values,
          email: values.email || undefined,
          code: values.code || undefined,
        },
      });
      onUpdated(updated);
      onModeChange('view');
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : 'Failed to update location',
      );
    }
  }

  if (mode === 'view') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-xl font-semibold text-slate-900 dark:text-white">
            {location.name}
          </h3>
          {location.isDefault ? <Badge tone="blue">Default</Badge> : null}
          <Badge tone={location.isActive ? 'green' : 'gray'}>
            {location.isActive ? 'Active' : 'Inactive'}
          </Badge>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <DetailField label="Code" value={location.code} />
          <DetailField label="Slug" value={location.slug} />
          <DetailField label="Phone" value={location.phone} />
          <DetailField label="Email" value={location.email} />
          <div className="sm:col-span-2">
            <DetailField label="Address" value={formatAddress(location)} />
          </div>
          <DetailField
            label="Created"
            value={new Date(location.createdAt).toLocaleString()}
          />
          <DetailField
            label="Updated"
            value={new Date(location.updatedAt).toLocaleString()}
          />
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button onClick={() => onModeChange('edit')}>
            <Pencil className="mr-2 h-4 w-4" />
            Edit location
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="md:col-span-2">
          <Label htmlFor="location-name">Name</Label>
          <Input id="location-name" {...register('name')} />
          {errors.name ? (
            <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
          ) : null}
        </div>

        <div>
          <Label htmlFor="location-code">Code</Label>
          <Input id="location-code" {...register('code')} />
        </div>
        <div>
          <Label htmlFor="location-phone">Phone</Label>
          <Input id="location-phone" {...register('phone')} />
        </div>

        <div className="md:col-span-2">
          <Label htmlFor="location-address1">Address line 1</Label>
          <Input id="location-address1" {...register('addressLine1')} />
        </div>
        <div className="md:col-span-2">
          <Label htmlFor="location-address2">Address line 2</Label>
          <Input id="location-address2" {...register('addressLine2')} />
        </div>

        <div>
          <Label htmlFor="location-city">City</Label>
          <Input id="location-city" {...register('city')} />
        </div>
        <div>
          <Label htmlFor="location-state">State</Label>
          <Input id="location-state" {...register('state')} />
        </div>
        <div>
          <Label htmlFor="location-country">Country</Label>
          <Input id="location-country" {...register('country')} />
        </div>
        <div>
          <Label htmlFor="location-postal">Postal code</Label>
          <Input id="location-postal" {...register('postalCode')} />
        </div>

        <div className="md:col-span-2">
          <Label htmlFor="location-email">Email</Label>
          <Input id="location-email" type="email" {...register('email')} />
          {errors.email ? (
            <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
          ) : null}
        </div>

        <div className="md:col-span-2 flex flex-wrap gap-6">
          <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={watch('isActive') ?? true}
              disabled={location.isDefault}
              onChange={(event) => setValue('isActive', event.target.checked)}
              className="rounded border-slate-300"
            />
            Active location
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={watch('isDefault') ?? false}
              onChange={(event) => setValue('isDefault', event.target.checked)}
              className="rounded border-slate-300"
            />
            Set as default location
          </label>
        </div>
      </div>

      {location.isDefault ? (
        <p className="text-sm text-slate-500">
          The default location cannot be deactivated.
        </p>
      ) : null}

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
        <Button
          type="button"
          variant="outline"
          onClick={() => onModeChange('view')}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isSubmitting || updateLocation.isPending}
        >
          {isSubmitting || updateLocation.isPending
            ? 'Saving…'
            : 'Save changes'}
        </Button>
      </div>
    </form>
  );
}
