'use client';

import {
  useAssignPropertyEstateProperties,
  useProperties,
  usePropertyEstate,
  useUnassignPropertyEstateProperty,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { Button, Dialog } from '@saas/ui';
import { ArrowLeft, Link2 } from 'lucide-react';
import Link from 'next/link';
import { use, useMemo, useState } from 'react';
import { EstatesAddonGate } from '../../../../../components/properties/estates-addon-gate';
import { PropertyEstateOverviewPanel } from '../../../../../components/properties/property-estate-overview-panel';

export default function PropertyEstateDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [error, setError] = useState<string | null>(null);
  const [assignOpen, setAssignOpen] = useState(false);
  const [selectedPropertyIds, setSelectedPropertyIds] = useState<string[]>([]);

  const { data: estate, isLoading } = usePropertyEstate(id);
  const { data: availableProperties } = useProperties(
    { limit: 100 },
    assignOpen,
  );
  const assignProperties = useAssignPropertyEstateProperties();
  const unassignProperty = useUnassignPropertyEstateProperty();

  const unassignedProperties = useMemo(() => {
    const assignedIds = new Set(
      estate?.properties.map((property) => property.id),
    );
    return (availableProperties?.data ?? []).filter(
      (property) => !assignedIds.has(property.id),
    );
  }, [availableProperties?.data, estate?.properties]);

  function togglePropertySelection(propertyId: string) {
    setSelectedPropertyIds((current) =>
      current.includes(propertyId)
        ? current.filter((item) => item !== propertyId)
        : [...current, propertyId],
    );
  }

  async function handleAssign() {
    if (selectedPropertyIds.length === 0) {
      return;
    }
    setError(null);
    try {
      await assignProperties.mutateAsync({
        id,
        input: { propertyIds: selectedPropertyIds },
      });
      setSelectedPropertyIds([]);
      setAssignOpen(false);
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : 'Failed to assign properties',
      );
    }
  }

  async function handleUnassign(propertyId: string, propertyName: string) {
    if (!window.confirm(`Remove "${propertyName}" from this estate?`)) {
      return;
    }
    setError(null);
    try {
      await unassignProperty.mutateAsync({ estateId: id, propertyId });
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : 'Failed to unassign property',
      );
    }
  }

  return (
    <EstatesAddonGate
      title={estate?.name ?? 'Estate'}
      description="Portfolio overview, revenue insights, and assigned properties"
      action={
        <div className="flex gap-2">
          <Link href="/dashboard/properties/estates">
            <Button variant="outline">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to estates
            </Button>
          </Link>
          <Button onClick={() => setAssignOpen(true)}>
            <Link2 className="mr-2 h-4 w-4" />
            Assign properties
          </Button>
        </div>
      }
    >
      {error ? <p className="mb-4 text-sm text-red-600">{error}</p> : null}

      {isLoading ? (
        <p className="text-sm text-slate-500">Loading estate…</p>
      ) : estate ? (
        <PropertyEstateOverviewPanel
          estate={estate}
          onUnassignProperty={handleUnassign}
          unassignPending={unassignProperty.isPending}
        />
      ) : (
        <p className="text-sm text-slate-500">Estate not found.</p>
      )}

      <Dialog
        open={assignOpen}
        onClose={() => {
          setAssignOpen(false);
          setSelectedPropertyIds([]);
        }}
        title="Assign properties"
        description="Select properties to add to this estate"
        size="md"
      >
        <div className="space-y-4">
          {unassignedProperties.length === 0 ? (
            <p className="text-sm text-slate-500">
              All available properties are already assigned or none exist yet.
            </p>
          ) : (
            <div className="max-h-72 space-y-2 overflow-y-auto rounded-lg border border-slate-200 p-3 dark:border-slate-700">
              {unassignedProperties.map((property) => (
                <label
                  key={property.id}
                  className="flex cursor-pointer items-start gap-3 rounded-md p-2 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <input
                    type="checkbox"
                    checked={selectedPropertyIds.includes(property.id)}
                    onChange={() => togglePropertySelection(property.id)}
                  />
                  <span>
                    <span className="block font-medium text-slate-900 dark:text-slate-100">
                      {property.name}
                    </span>
                    <span className="text-xs text-slate-500">
                      {[property.propertyCode, property.city]
                        .filter(Boolean)
                        .join(' · ') || 'No code or city'}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          )}

          {error ? <p className="text-sm text-red-600">{error}</p> : null}

          <div className="flex gap-2">
            <Button
              disabled={
                selectedPropertyIds.length === 0 || assignProperties.isPending
              }
              onClick={handleAssign}
            >
              Assign selected
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setAssignOpen(false);
                setSelectedPropertyIds([]);
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      </Dialog>
    </EstatesAddonGate>
  );
}
