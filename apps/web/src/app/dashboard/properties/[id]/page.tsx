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
import { PropertiesAddonGate } from '../../../../components/properties/properties-addon-gate';
import { useCanonicalPropertyUrl } from '../../../../lib/use-canonical-property-url';

export default function PropertyDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const { data: property, isLoading, error } = useProperty(params.id);
  useCanonicalPropertyUrl(property);
  const { data: statuses } = usePropertyStatusOptions();
  const updateProperty = useUpdateProperty();
  const deleteProperty = useDeleteProperty();
  const [actionError, setActionError] = useState<string | null>(null);

  async function handleStatusChange(slug: string) {
    if (!property) {
      return;
    }

    setActionError(null);
    try {
      await updateProperty.mutateAsync({
        id: property.id,
        input: { status: slug },
      });
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : 'Failed to update status.',
      );
    }
  }

  async function handleDelete() {
    if (!property) {
      return;
    }

    if (
      !window.confirm(
        `Delete "${property.name}"? This will archive the property.`,
      )
    ) {
      return;
    }

    setActionError(null);
    try {
      await deleteProperty.mutateAsync(property.id);
      router.push('/dashboard/properties/manage');
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : 'Failed to delete property.',
      );
    }
  }

  return (
    <PropertiesAddonGate
      title={property?.name ?? 'Property'}
      description="Property details, units, owners, and media"
      action={
        <Link href="/dashboard/properties/listing">
          <Button variant="outline" size="sm" className="cursor-pointer">
            <ArrowLeft className="h-4 w-4" />
            Back to properties
          </Button>
        </Link>
      }
    >
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
          <p className="mt-3 text-sm text-slate-500">Loading property...</p>
        </div>
      ) : error || !property ? (
        <div className="space-y-4">
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            Property not found.
          </div>
        </div>
      ) : (
        <>
          <PropertyDetailView
            property={property}
            statuses={statuses}
            statusUpdating={updateProperty.isPending}
            onStatusChange={handleStatusChange}
          />

          {actionError ? (
            <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {actionError}
            </div>
          ) : null}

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
      )}
    </PropertiesAddonGate>
  );
}
