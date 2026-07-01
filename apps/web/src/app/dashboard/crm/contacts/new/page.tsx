'use client';

import { CRM_CONTACT_TYPES } from '@saas/constants';
import { useCreateCrmContact } from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { PageHeader } from '@saas/navigation';
import {
  Button,
  Card,
  CardBody,
  Input,
  Label,
  SearchableSelect,
  Textarea,
} from '@saas/ui';
import {
  CreateCrmContactInput,
  createCrmContactSchema,
} from '@saas/validation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

export default function NewCrmContactPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const createContact = useCreateCrmContact();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreateCrmContactInput>({
    resolver: zodResolver(createCrmContactSchema),
    defaultValues: { type: 'lead' },
  });

  async function onSubmit(values: CreateCrmContactInput) {
    setError(null);
    try {
      const contact = await createContact.mutateAsync({
        ...values,
        email: values.email || undefined,
      });
      router.push(`/dashboard/crm/contacts/${contact.id}`);
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : 'Failed to create contact',
      );
    }
  }

  return (
    <>
      <PageHeader
        title="New contact"
        description="Add a person or organization"
      />

      <Card>
        <CardBody>
          <form
            className="grid gap-4 md:grid-cols-2"
            onSubmit={handleSubmit(onSubmit)}
          >
            <div>
              <Label htmlFor="firstName">First name</Label>
              <Input id="firstName" {...register('firstName')} />
              {errors.firstName ? (
                <p className="mt-1 text-sm text-red-600">
                  {errors.firstName.message}
                </p>
              ) : null}
            </div>
            <div>
              <Label htmlFor="lastName">Last name</Label>
              <Input id="lastName" {...register('lastName')} />
              {errors.lastName ? (
                <p className="mt-1 text-sm text-red-600">
                  {errors.lastName.message}
                </p>
              ) : null}
            </div>
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" {...register('email')} />
            </div>
            <div>
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" {...register('phone')} />
            </div>
            <div>
              <Label htmlFor="company">Company</Label>
              <Input id="company" {...register('company')} />
            </div>
            <div>
              <Label>Type</Label>
              <SearchableSelect
                value={watch('type') ?? 'lead'}
                onChange={(value) =>
                  setValue('type', value as CreateCrmContactInput['type'])
                }
                options={CRM_CONTACT_TYPES.map((item) => ({
                  value: item.value,
                  label: item.label,
                }))}
                name="contactType"
                label="Contact type"
              />
            </div>
            <div className="md:col-span-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea id="notes" rows={4} {...register('notes')} />
            </div>

            {error ? (
              <p className="md:col-span-2 text-sm text-red-600">{error}</p>
            ) : null}

            <div className="md:col-span-2 flex gap-2">
              <Button
                type="submit"
                disabled={isSubmitting || createContact.isPending}
              >
                Create contact
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push('/dashboard/crm/contacts')}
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
