'use client';

import { CRM_LEAD_SOURCES } from '@saas/constants';
import {
  useCreateCrmLead,
  useCrmPipelineStages,
  useProperties,
  useUploadCrmContactProfilePicture,
} from '@saas/hooks';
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
import { CreateCrmLeadInput, createCrmLeadSchema } from '@saas/validation';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { CrmContactPhotoPicker } from '../../../../../components/crm/crm-contact-photo-picker';

export default function NewCrmLeadPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const createLead = useCreateCrmLead();
  const uploadPhoto = useUploadCrmContactProfilePicture();
  const { data: stages } = useCrmPipelineStages();
  const { data: properties } = useProperties({ limit: 100 });

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreateCrmLeadInput>({
    resolver: zodResolver(createCrmLeadSchema),
    defaultValues: {
      source: 'walk_in',
    },
  });

  const stageOptions = useMemo(
    () =>
      (stages ?? []).map((stage) => ({
        value: stage.id,
        label: stage.label,
      })),
    [stages],
  );

  const propertyOptions = useMemo(
    () => [
      { value: '', label: 'No property linked' },
      ...(properties?.data ?? []).map((property) => ({
        value: property.id,
        label: property.name,
      })),
    ],
    [properties?.data],
  );

  const sourceOptions = CRM_LEAD_SOURCES.map((item) => ({
    value: item.value,
    label: item.label,
  }));

  async function onSubmit(values: CreateCrmLeadInput) {
    setError(null);
    try {
      const lead = await createLead.mutateAsync({
        ...values,
        propertyId: values.propertyId || undefined,
        pipelineStageId: values.pipelineStageId || undefined,
        email: values.email || undefined,
      });
      if (photoFile && lead.contactId) {
        await uploadPhoto.mutateAsync({
          contactId: lead.contactId,
          file: photoFile,
        });
      }
      router.push(`/dashboard/crm/leads/${lead.id}`);
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : 'Failed to create lead',
      );
    }
  }

  return (
    <>
      <PageHeader
        title="Add lead"
        description="Capture a new sales opportunity before it goes cold"
      />

      <Card>
        <CardBody>
          <form
            className="grid gap-4 md:grid-cols-2"
            onSubmit={handleSubmit(onSubmit)}
          >
            <div className="md:col-span-2">
              <CrmContactPhotoPicker
                file={photoFile}
                onChange={setPhotoFile}
                disabled={
                  isSubmitting || createLead.isPending || uploadPhoto.isPending
                }
              />
              {photoFile ? (
                <p className="mt-2 text-xs text-slate-500">
                  First and last name are required to save this photo on the
                  contact record.
                </p>
              ) : null}
            </div>

            <div className="md:col-span-2">
              <Label htmlFor="title">Lead title</Label>
              <Input
                id="title"
                placeholder="e.g. 3-bed apartment inquiry — Victoria Island"
                {...register('title')}
              />
              {errors.title ? (
                <p className="mt-1 text-sm text-red-600">
                  {errors.title.message}
                </p>
              ) : null}
            </div>

            <div>
              <Label htmlFor="firstName">First name</Label>
              <Input
                id="firstName"
                placeholder="Adaeze"
                {...register('firstName')}
              />
            </div>
            <div>
              <Label htmlFor="lastName">Last name</Label>
              <Input
                id="lastName"
                placeholder="Okonkwo"
                {...register('lastName')}
              />
            </div>

            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="adaeze@company.com"
                {...register('email')}
              />
            </div>
            <div>
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                placeholder="+234 800 000 0000"
                {...register('phone')}
              />
            </div>

            <div>
              <Label htmlFor="company">Company</Label>
              <Input
                id="company"
                placeholder="Acme Properties Ltd"
                {...register('company')}
              />
            </div>
            <div>
              <Label htmlFor="value">Deal value (₦)</Label>
              <Input
                id="value"
                type="number"
                step="0.01"
                placeholder="5000000"
                {...register('value')}
              />
            </div>

            <div>
              <Label>Pipeline stage</Label>
              <SearchableSelect
                value={watch('pipelineStageId') ?? ''}
                onChange={(value) =>
                  setValue('pipelineStageId', value || undefined)
                }
                options={stageOptions}
                placeholder="Select starting stage"
              />
            </div>
            <div>
              <Label>Lead source</Label>
              <SearchableSelect
                value={watch('source') ?? 'walk_in'}
                onChange={(value) =>
                  setValue('source', value as CreateCrmLeadInput['source'])
                }
                options={sourceOptions}
                placeholder="How did they find you?"
              />
            </div>

            <div className="md:col-span-2">
              <Label>Linked property</Label>
              <SearchableSelect
                value={watch('propertyId') ?? ''}
                onChange={(value) => setValue('propertyId', value || undefined)}
                options={propertyOptions}
                placeholder="Attach a listing to this lead"
              />
            </div>

            <div className="md:col-span-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                rows={4}
                placeholder="Interested in viewing this weekend. Budget flexible. Follow up by Friday."
                {...register('notes')}
              />
            </div>

            {error ? (
              <p className="md:col-span-2 text-sm text-red-600">{error}</p>
            ) : null}

            <div className="md:col-span-2 flex gap-2">
              <Button
                type="submit"
                disabled={
                  isSubmitting || createLead.isPending || uploadPhoto.isPending
                }
              >
                <Check className="mr-2 h-4 w-4" />
                Create lead
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push('/dashboard/crm/leads')}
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
