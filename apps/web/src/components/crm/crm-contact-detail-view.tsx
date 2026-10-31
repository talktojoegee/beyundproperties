'use client';

import {
  useArchiveCrmContact,
  useCrmActivities,
  useCrmContact,
  useCrmLeads,
  useRemoveCrmContactProfilePicture,
  useUpdateCrmContact,
  useUploadCrmContactProfilePicture,
} from '@saas/hooks';
import { CRM_CONTACT_PROFILE_PHOTO_ACCEPT } from '@saas/constants';
import { ApiError } from '@saas/api-client';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  CurrencyDisplay,
  Dialog,
  cn,
} from '@saas/ui';
import {
  CreateCrmContactInput,
  createCrmContactSchema,
} from '@saas/validation';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  Building2,
  Calendar,
  Mail,
  MessageSquare,
  Pencil,
  Phone,
  Receipt,
  Smartphone,
  Target,
  Archive,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  formatContactName,
  getContactTypeAccent,
  getStageBadgeTone,
  getStageGlassAccent,
  resolveContactImageUrl,
} from '../../lib/crm-utils';
import { CrmContactFormFields } from './crm-contact-form-fields';
import { CrmContactPhotoPicker } from './crm-contact-photo-picker';
import {
  CrmContactOwnedPropertiesPanel,
  CrmContactOwnershipDocumentsPanel,
} from './crm-contact-property-sections';
import { CrmContactKycPanel } from './crm-contact-kyc-panel';
import { CrmActivityLog } from './crm-activity-log';

export function CrmContactDetailView({ contactId }: { contactId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [messageChannel, setMessageChannel] = useState<'email' | 'sms' | null>(
    null,
  );
  const [photoFile, setPhotoFile] = useState<File | null | undefined>(
    undefined,
  );

  const { data: contact, isLoading } = useCrmContact(contactId);
  const { data: leads } = useCrmLeads({ limit: 50 }, Boolean(contact));
  const { data: activities } = useCrmActivities({
    contactId,
    limit: 12,
  });
  const updateContact = useUpdateCrmContact();
  const archiveContact = useArchiveCrmContact();
  const uploadProfilePicture = useUploadCrmContactProfilePicture();
  const removeProfilePicture = useRemoveCrmContactProfilePicture();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreateCrmContactInput>({
    resolver: zodResolver(createCrmContactSchema),
    defaultValues: { type: 'lead' },
  });

  const busy =
    isSubmitting ||
    updateContact.isPending ||
    uploadProfilePicture.isPending ||
    removeProfilePicture.isPending;

  useEffect(() => {
    if (!contact) return;
    reset({
      firstName: contact.firstName,
      lastName: contact.lastName,
      email: contact.email ?? '',
      phone: contact.phone ?? '',
      company: contact.company ?? '',
      notes: contact.notes ?? '',
      type: contact.type as CreateCrmContactInput['type'],
    });
  }, [contact, reset]);

  async function onSubmit(values: CreateCrmContactInput) {
    if (!contact) return;
    setError(null);
    setSuccess(null);
    try {
      await updateContact.mutateAsync({
        id: contact.id,
        input: values,
      });
      if (photoFile) {
        await uploadProfilePicture.mutateAsync({
          contactId: contact.id,
          file: photoFile,
        });
      } else if (photoFile === null && contact.profilePictureUrl) {
        await removeProfilePicture.mutateAsync(contact.id);
      }
      setPhotoFile(undefined);
      setEditOpen(false);
      setSuccess('Contact updated successfully.');
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Failed to update contact.',
      );
    }
  }

  async function handleArchive() {
    if (!contact || !window.confirm('Archive this contact?')) return;
    await archiveContact.mutateAsync(contact.id);
    router.push('/dashboard/crm/contacts');
  }

  async function handleProfilePictureChange(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !contact) {
      return;
    }

    setError(null);
    setSuccess(null);
    try {
      await uploadProfilePicture.mutateAsync({ contactId: contact.id, file });
      setSuccess('Profile photo updated.');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Failed to update profile photo.',
      );
    }
  }

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-48 rounded-3xl bg-slate-100 dark:bg-slate-800" />
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="h-24 rounded-2xl bg-slate-100 dark:bg-slate-800" />
          <div className="h-24 rounded-2xl bg-slate-100 dark:bg-slate-800" />
          <div className="h-24 rounded-2xl bg-slate-100 dark:bg-slate-800" />
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="h-72 rounded-2xl bg-slate-100 dark:bg-slate-800" />
          <div className="h-72 rounded-2xl bg-slate-100 dark:bg-slate-800" />
        </div>
      </div>
    );
  }

  if (!contact) {
    return (
      <div className="rounded-2xl border border-dashed px-6 py-12 text-center">
        <p className="text-slate-600">Contact not found.</p>
        <Link href="/dashboard/crm/contacts" className="mt-4 inline-block">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4" />
            Back to contacts
          </Button>
        </Link>
      </div>
    );
  }

  const accent = getContactTypeAccent(contact.type);
  const name = formatContactName(contact.firstName, contact.lastName);
  const profileImageUrl = resolveContactImageUrl(contact.profilePictureUrl);
  const initials = name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const relatedLeads =
    leads?.data.filter((lead) => lead.contactId === contact.id) ?? [];
  const activityCount = activities?.meta.total ?? activities?.data.length ?? 0;

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/crm/contacts"
        className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-brand-600"
      >
        <ArrowLeft className="h-4 w-4" />
        All contacts
      </Link>

      {success ? (
        <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
          {success}
        </div>
      ) : null}

      <section className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-slate-900/60 sm:p-8">
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <label className="group relative shrink-0 cursor-pointer">
              <div
                className={cn(
                  'flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl text-2xl font-bold text-white ring-offset-2 transition group-hover:ring-2 group-hover:ring-brand-400',
                  !profileImageUrl && accent.avatar,
                )}
              >
                {profileImageUrl ? (
                  <img
                    src={profileImageUrl}
                    alt={name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  initials || '?'
                )}
              </div>
              <span className="pointer-events-none absolute inset-x-0 bottom-0 rounded-b-3xl bg-black/50 py-1 text-center text-[10px] font-medium text-white opacity-0 transition group-hover:opacity-100">
                Change photo
              </span>
              <input
                type="file"
                className="hidden"
                accept={CRM_CONTACT_PROFILE_PHOTO_ACCEPT}
                disabled={uploadProfilePicture.isPending}
                onChange={handleProfilePictureChange}
              />
            </label>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">
                  {name}
                </h1>
                <Badge tone={accent.badge} className="capitalize">
                  {contact.type}
                </Badge>
              </div>
              {contact.company ? (
                <p className="mt-2 flex items-center gap-2 text-slate-500">
                  <Building2 className="h-4 w-4 shrink-0" />
                  {contact.company}
                </p>
              ) : null}
              <div className="mt-4 flex flex-wrap gap-2">
                {contact.email ? (
                  <a
                    href={`mailto:${contact.email}`}
                    className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-3 py-1.5 text-sm text-slate-700 transition hover:border-brand-300 hover:text-brand-600 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-200"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    {contact.email}
                  </a>
                ) : null}
                {contact.phone ? (
                  <a
                    href={`tel:${contact.phone}`}
                    className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-3 py-1.5 text-sm text-slate-700 transition hover:border-brand-300 hover:text-brand-600 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-200"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    {contact.phone}
                  </a>
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!contact.email}
              title={
                contact.email ? `Email ${contact.email}` : 'No email on file'
              }
              onClick={() => setMessageChannel('email')}
            >
              <Mail className="h-4 w-4" />
              Email
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!contact.phone}
              title={
                contact.phone ? `SMS ${contact.phone}` : 'No phone on file'
              }
              onClick={() => setMessageChannel('sms')}
            >
              <Smartphone className="h-4 w-4" />
              SMS
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setError(null);
                setPhotoFile(undefined);
                setEditOpen(true);
              }}
            >
              <Pencil className="h-4 w-4" />
              Edit
            </Button>
            <Link href={`/dashboard/crm/invoices/new?contactId=${contact.id}`}>
              <Button size="sm">
                <Receipt className="h-4 w-4" />
                Create invoice
              </Button>
            </Link>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-amber-700 hover:bg-amber-50 dark:text-amber-400"
              onClick={handleArchive}
              disabled={archiveContact.isPending}
            >
              <Archive className="h-4 w-4" />
              Archive
            </Button>
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500/10 text-brand-600">
              <Target className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Related leads
              </p>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {contact.leadCount}
              </p>
            </div>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600">
              <MessageSquare className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Activities
              </p>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {activityCount}
              </p>
            </div>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
              <Calendar className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Member since
              </p>
              <p className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {new Date(contact.createdAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </p>
            </div>
          </div>
        </div>
      </div>

      {contact.notes ? (
        <Card>
          <CardHeader
            title="Profile notes"
            description="Saved on the contact record"
          />
          <CardBody>
            <div className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-sm leading-relaxed text-slate-700 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-300">
              {contact.notes}
            </div>
          </CardBody>
        </Card>
      ) : null}

      <CrmActivityLog
        contactId={contact.id}
        recipientName={name}
        email={contact.email}
        phone={contact.phone}
        messageChannel={messageChannel}
        onMessageChannelChange={setMessageChannel}
      />

      <CrmContactKycPanel contact={contact} />

      <div className="grid gap-6 lg:grid-cols-2">
        <CrmContactOwnedPropertiesPanel contactId={contact.id} />
        <CrmContactOwnershipDocumentsPanel contactId={contact.id} />
      </div>

      <Card>
        <CardHeader
          title="Related leads"
          description="Pipeline opportunities linked to this contact"
          action={
            relatedLeads.length ? (
              <Link
                href="/dashboard/crm/leads"
                className="text-sm font-medium text-brand-600 hover:underline"
              >
                View pipeline
              </Link>
            ) : null
          }
        />
        <CardBody>
          {!relatedLeads.length ? (
            <div className="rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center dark:border-slate-700">
              <Target className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-3 text-sm text-slate-500">
                No related leads yet
              </p>
              <Link
                href="/dashboard/crm/leads/new"
                className="mt-3 inline-block text-sm font-medium text-brand-600 hover:underline"
              >
                Create a lead
              </Link>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {relatedLeads.map((lead) => {
                const stageAccent = getStageGlassAccent(
                  lead.pipelineStageColor,
                );
                return (
                  <Link
                    key={lead.id}
                    href={`/dashboard/crm/leads/${lead.id}`}
                    className={cn(
                      'group relative block overflow-hidden rounded-xl border border-slate-200 p-4 transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md dark:border-slate-700 dark:hover:border-brand-500/40',
                      'border-l-4',
                      stageAccent.border,
                    )}
                  >
                    <div
                      className={cn(
                        'pointer-events-none absolute inset-0 bg-gradient-to-r opacity-0 transition group-hover:opacity-100',
                        stageAccent.glow,
                      )}
                    />
                    <div className="relative flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 group-hover:text-brand-600 dark:text-slate-100">
                          {lead.title}
                        </p>
                        {lead.value ? (
                          <p className="mt-1 text-sm font-medium text-slate-700 dark:text-slate-300">
                            <CurrencyDisplay amount={lead.value} />
                          </p>
                        ) : null}
                        <p className="mt-1 text-xs text-slate-500">
                          Added {new Date(lead.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <Badge tone={getStageBadgeTone(lead.pipelineStageColor)}>
                        {lead.pipelineStageLabel}
                      </Badge>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </CardBody>
      </Card>

      <Dialog
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit contact"
        description="Update contact details and CRM classification."
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <CrmContactPhotoPicker
            existingUrl={contact.profilePictureUrl}
            file={photoFile}
            onChange={setPhotoFile}
            disabled={busy}
          />
          <CrmContactFormFields
            register={register}
            errors={errors}
            setValue={setValue}
            watch={watch}
            busy={busy}
            defaultType={contact.type as CreateCrmContactInput['type']}
            idPrefix="contact-detail-"
          />
          {error ? (
            <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </div>
          ) : null}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={busy}>
              Save changes
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
