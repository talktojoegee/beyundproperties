'use client';

import {
  useCreateCrmContact,
  useUploadCrmContactProfilePicture,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { PageHeader } from '@saas/navigation';
import { Button, Card, CardBody } from '@saas/ui';
import {
  CreateCrmContactInput,
  createCrmContactSchema,
} from '@saas/validation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { CrmContactFormFields } from '../../../../../components/crm/crm-contact-form-fields';
import { CrmContactPhotoPicker } from '../../../../../components/crm/crm-contact-photo-picker';

export default function NewCrmContactPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const createContact = useCreateCrmContact();
  const uploadPhoto = useUploadCrmContactProfilePicture();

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
      if (photoFile) {
        await uploadPhoto.mutateAsync({
          contactId: contact.id,
          file: photoFile,
        });
      }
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
          <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
            <CrmContactPhotoPicker
              file={photoFile}
              onChange={setPhotoFile}
              disabled={
                isSubmitting || createContact.isPending || uploadPhoto.isPending
              }
            />
            <CrmContactFormFields
              register={register}
              errors={errors}
              setValue={setValue}
              watch={watch}
              busy={
                isSubmitting || createContact.isPending || uploadPhoto.isPending
              }
            />
            {error ? <p className="text-sm text-red-600">{error}</p> : null}
            <Button
              type="submit"
              loading={
                isSubmitting || createContact.isPending || uploadPhoto.isPending
              }
            >
              Create contact
            </Button>
          </form>
        </CardBody>
      </Card>
    </>
  );
}
