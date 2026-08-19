'use client';

import {
  downloadPropertyOwnershipDocument,
  useContactOwnershipDocuments,
  usePropertyOwner,
  useUpdatePropertyOwner,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { CreateOwnerInput, createOwnerSchema } from '@saas/validation';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Dialog,
  cn,
} from '@saas/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  Building2,
  Download,
  ExternalLink,
  Home,
  Mail,
  Pencil,
  Phone,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { CrmContactFormFields } from '../crm/crm-contact-form-fields';
import { getContactTypeAccent } from '../../lib/crm-utils';

export function PropertyOwnerProfileView({ ownerId }: { ownerId: string }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const { data: owner, isLoading } = usePropertyOwner(ownerId);
  const { data: documents } = useContactOwnershipDocuments(owner?.contactId ?? '');
  const updateOwner = useUpdatePropertyOwner();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreateOwnerInput>({
    resolver: zodResolver(createOwnerSchema),
    defaultValues: { type: 'client' },
  });

  const busy = isSubmitting || updateOwner.isPending;
  const accent = getContactTypeAccent(owner?.type ?? 'client');
  const name = owner
    ? `${owner.firstName} ${owner.lastName}`.trim()
    : '';
  const initials = name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  useEffect(() => {
    if (!modalOpen || !owner) return;
    reset({
      firstName: owner.firstName,
      lastName: owner.lastName,
      email: owner.email ?? '',
      phone: owner.phone ?? '',
      company: owner.company ?? '',
      type: (owner.type as CreateOwnerInput['type']) ?? 'client',
      notes: owner.notes ?? '',
    });
  }, [owner, modalOpen, reset]);

  async function onSubmit(values: CreateOwnerInput) {
    setError(null);
    try {
      await updateOwner.mutateAsync({ id: ownerId, input: values });
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save owner.');
    }
  }

  async function handleDownload(documentId: string, fileName: string) {
    setError(null);
    setDownloadingId(documentId);
    try {
      await downloadPropertyOwnershipDocument(documentId, fileName);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Failed to download document.',
      );
    } finally {
      setDownloadingId(null);
    }
  }

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-40 rounded-3xl bg-slate-100 dark:bg-slate-800" />
        <div className="h-64 rounded-2xl bg-slate-100 dark:bg-slate-800" />
      </div>
    );
  }

  if (!owner) {
    return (
      <div className="rounded-2xl border border-dashed px-6 py-12 text-center">
        <p className="text-slate-600">Owner not found.</p>
        <Link href="/dashboard/properties/owners" className="mt-4 inline-block">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4" />
            Back to owners
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/properties/owners"
        className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-brand-600"
      >
        <ArrowLeft className="h-4 w-4" />
        All owners
      </Link>

      <section
        className={cn(
          'relative overflow-hidden rounded-3xl bg-gradient-to-br p-[1px] shadow-xl',
          accent.frame,
        )}
      >
        <div className="relative rounded-[23px] bg-white/95 p-6 dark:bg-slate-900/95 sm:p-8">
          <div
            className={cn(
              'pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full opacity-30 blur-2xl',
              accent.glow,
            )}
          />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start">
            <div
              className={cn(
                'flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl text-2xl font-bold text-white shadow-lg',
                accent.avatar,
              )}
            >
              {initials || '?'}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">
                    {name}
                  </h1>
                  {owner.company ? (
                    <p className="mt-1 flex items-center gap-1.5 text-slate-500">
                      <Building2 className="h-4 w-4" />
                      {owner.company}
                    </p>
                  ) : null}
                  <Badge tone={accent.badge} className="mt-3 capitalize">
                    {owner.type ?? 'owner'}
                  </Badge>
                </div>
                <div className="flex flex-wrap gap-2">
                  {owner.contactId ? (
                    <Link href={`/dashboard/crm/contacts/${owner.contactId}`}>
                      <Button variant="outline" size="sm">
                        <ExternalLink className="h-4 w-4" />
                        CRM profile
                      </Button>
                    </Link>
                  ) : null}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setError(null);
                      setModalOpen(true);
                    }}
                  >
                    <Pencil className="h-4 w-4" />
                    Edit
                  </Button>
                </div>
              </div>

              <dl className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {owner.email ? (
                  <div className="flex items-center gap-2 text-sm">
                    <Mail className="h-4 w-4 text-slate-400" />
                    <span>{owner.email}</span>
                  </div>
                ) : null}
                {owner.phone ? (
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="h-4 w-4 text-slate-400" />
                    <span>{owner.phone}</span>
                  </div>
                ) : null}
                <div className="flex items-center gap-2 text-sm">
                  <Home className="h-4 w-4 text-slate-400" />
                  <span>
                    {owner.properties.length} owned propert
                    {owner.properties.length === 1 ? 'y' : 'ies'}
                  </span>
                </div>
              </dl>

              {owner.notes ? (
                <p className="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600 dark:bg-slate-800/50 dark:text-slate-300">
                  {owner.notes}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <Card>
        <CardHeader
          title="Owned properties"
          description="Properties linked to this owner with current share percentages."
        />
        <CardBody>
          {!owner.properties.length ? (
            <p className="text-sm text-slate-500">No property allocations yet.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {owner.properties.map((property) => (
                <Link
                  key={property.propertyId}
                  href={`/dashboard/properties/ownership-records/${property.propertyId}`}
                  className="group flex items-center justify-between rounded-xl border border-slate-200 p-4 transition hover:border-brand-300 hover:bg-brand-50/30 dark:border-slate-700 dark:hover:border-brand-500/40"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900 group-hover:text-brand-600 dark:text-slate-100">
                      {property.propertyName}
                    </p>
                    {property.propertyCode ? (
                      <p className="text-xs text-slate-500">{property.propertyCode}</p>
                    ) : null}
                    <p className="mt-1 text-xs text-slate-400">
                      Since {new Date(property.allocatedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge tone="brand">{property.ownershipPct}%</Badge>
                </Link>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      {owner.contactId && documents?.documents?.length ? (
        <Card>
          <CardHeader title="Ownership documents" />
          <CardBody>
            <ul className="space-y-2">
              {documents.documents.map((doc) => (
                <li
                  key={doc.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{doc.fileName}</p>
                    <p className="text-xs text-slate-500">{doc.documentLabel}</p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    loading={downloadingId === doc.id}
                    onClick={() => handleDownload(doc.id, doc.fileName)}
                  >
                    <Download className="h-4 w-4" />
                    Download
                  </Button>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      ) : null}

      <Dialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Edit owner"
        description="Update the CRM contact linked to this property owner."
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <CrmContactFormFields
            register={register}
            errors={errors}
            setValue={setValue}
            watch={watch}
            busy={busy}
            defaultType="client"
            idPrefix="owner-profile-"
          />
          {error ? (
            <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </div>
          ) : null}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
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
