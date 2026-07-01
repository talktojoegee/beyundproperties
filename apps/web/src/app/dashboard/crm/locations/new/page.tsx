'use client';

import { useCreateCrmLocation } from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { PageHeader } from '@saas/navigation';
import { Button, Card, CardBody, Input, Label } from '@saas/ui';
import {
  CreateCrmLocationInput,
  createCrmLocationSchema,
} from '@saas/validation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

export default function NewCrmLocationPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const createLocation = useCreateCrmLocation();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreateCrmLocationInput>({
    resolver: zodResolver(createCrmLocationSchema),
    defaultValues: { isActive: true, isDefault: false },
  });

  async function onSubmit(values: CreateCrmLocationInput) {
    setError(null);
    try {
      await createLocation.mutateAsync({
        ...values,
        email: values.email || undefined,
      });
      router.push('/dashboard/crm/locations/manage');
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : 'Failed to create location',
      );
    }
  }

  return (
    <>
      <PageHeader
        title="Add location"
        description="Create a business location for invoicing and operations"
      />

      <Card>
        <CardBody>
          <form
            className="grid gap-4 md:grid-cols-2"
            onSubmit={handleSubmit(onSubmit)}
          >
            <div className="md:col-span-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                placeholder="Main office"
                {...register('name')}
              />
              {errors.name ? (
                <p className="mt-1 text-sm text-red-600">
                  {errors.name.message}
                </p>
              ) : null}
            </div>

            <div>
              <Label htmlFor="code">Code</Label>
              <Input id="code" placeholder="HQ" {...register('code')} />
            </div>
            <div>
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" placeholder="+234..." {...register('phone')} />
            </div>

            <div className="md:col-span-2">
              <Label htmlFor="addressLine1">Address line 1</Label>
              <Input
                id="addressLine1"
                placeholder="Street address"
                {...register('addressLine1')}
              />
            </div>
            <div className="md:col-span-2">
              <Label htmlFor="addressLine2">Address line 2</Label>
              <Input
                id="addressLine2"
                placeholder="Suite, floor, etc."
                {...register('addressLine2')}
              />
            </div>

            <div>
              <Label htmlFor="city">City</Label>
              <Input id="city" placeholder="Lagos" {...register('city')} />
            </div>
            <div>
              <Label htmlFor="state">State</Label>
              <Input id="state" placeholder="Lagos" {...register('state')} />
            </div>
            <div>
              <Label htmlFor="country">Country</Label>
              <Input
                id="country"
                placeholder="Nigeria"
                {...register('country')}
              />
            </div>
            <div>
              <Label htmlFor="postalCode">Postal code</Label>
              <Input id="postalCode" {...register('postalCode')} />
            </div>

            <div className="md:col-span-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="location@company.com"
                {...register('email')}
              />
              {errors.email ? (
                <p className="mt-1 text-sm text-red-600">
                  {errors.email.message}
                </p>
              ) : null}
            </div>

            <div className="md:col-span-2 flex flex-wrap gap-6">
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={watch('isActive') ?? true}
                  onChange={(event) =>
                    setValue('isActive', event.target.checked)
                  }
                  className="rounded border-slate-300"
                />
                Active location
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={watch('isDefault') ?? false}
                  onChange={(event) =>
                    setValue('isDefault', event.target.checked)
                  }
                  className="rounded border-slate-300"
                />
                Set as default location
              </label>
            </div>

            {error ? (
              <p className="md:col-span-2 text-sm text-red-600">{error}</p>
            ) : null}

            <div className="md:col-span-2 flex gap-2">
              <Button
                type="submit"
                disabled={isSubmitting || createLocation.isPending}
              >
                {isSubmitting ? 'Saving…' : 'Create location'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push('/dashboard/crm/locations/manage')}
              >
                Cancel
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </>
  );
}
