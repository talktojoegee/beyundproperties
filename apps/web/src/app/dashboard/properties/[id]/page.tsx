'use client';

import {
  useDeleteProperty,
  useProperty,
  usePropertyStatusOptions,
  useUpdateProperty,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { Button } from '@saas/ui';
import { ArrowLeft, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { PropertyDetailView } from '../../../../components/properties/property-detail-view';

export default function PropertyDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const { data: property, isLoading, error } = useProperty(params.id);
  const { data: statuses } = usePropertyStatusOptions();
  const updateProperty = useUpdateProperty();
  const deleteProperty = useDeleteProperty();
  const [actionError, setActionError] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        <p className="mt-3 text-sm text-slate-500">Loading property...</p>
      </div>
    );
  }

  if (error || !property) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          Property not found
        </h1>
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          Property not found.
        </div>
        <Link href="/dashboard/properties">
          <Button variant="outline" size="sm" className="cursor-pointer">
            <ArrowLeft className="h-4 w-4" />
            Back to properties
          </Button>
        </Link>
      </div>
    );
  }

  async function handleStatusChange(slug: string) {
    setActionError(null);
    try {
      await updateProperty.mutateAsync({
        id: property!.id,
        input: { status: slug },
      });
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : 'Failed to update status.',
      );
    }
  }

  async function handleDelete() {
    if (
      !window.confirm(
        `Delete "${property?.name}"? This will archive the property.`,
      )
    ) {
      return;
    }

    setActionError(null);
    try {
      await deleteProperty.mutateAsync(property!.id);
      router.push('/dashboard/properties');
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : 'Failed to delete property.',
      );
    }
  }

  return (
    <>
      <PropertyDetailView
        property={property}
        statuses={statuses}
        statusUpdating={updateProperty.isPending}
        onStatusChange={handleStatusChange}
      />

      {actionError && (
        <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {actionError}
        </div>
      )}

      <div className="mt-8 border-t border-slate-200 pt-4 dark:border-slate-800">
        <Button
          variant="ghost"
          size="sm"
          className="cursor-pointer text-rose-600 hover:text-rose-700"
          loading={deleteProperty.isPending}
          onClick={handleDelete}
        >
          <Trash2 className="h-4 w-4" />
          Delete property
        </Button>
      </div>
    </>
  );
}
