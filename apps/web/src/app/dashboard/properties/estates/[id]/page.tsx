'use client';

import {
  useAssignPropertyEstateProperties,
  useProperties,
  usePropertyEstate,
  useUnassignPropertyEstateProperty,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { Button, Card, CardBody, Dialog, Switch } from '@saas/ui';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { use, useMemo, useState } from 'react';
import { EstatesAddonGate } from '../../../../../components/properties/estates-addon-gate';
import { PropertyEstateOverviewPanel } from '../../../../../components/properties/property-estate-overview-panel';

function formatLocationSubtitle(
  city: string | null,
  state: string | null,
  country: string,
): string {
  const parts = [city, state, country].filter(Boolean);
  return parts.length > 0
    ? parts.join(', ')
    : 'Estate details and assigned properties';
}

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

  const unassignedPropertyIds = useMemo(
    () => unassignedProperties.map((property) => property.id),
    [unassignedProperties],
  );

  const allUnassignedSelected =
    unassignedPropertyIds.length > 0 &&
    unassignedPropertyIds.every((propertyId) =>
      selectedPropertyIds.includes(propertyId),
    );

  function setPropertySelected(propertyId: string, selected: boolean) {
    setSelectedPropertyIds((current) =>
      selected
        ? current.includes(propertyId)
          ? current
          : [...current, propertyId]
        : current.filter((item) => item !== propertyId),
    );
  }

  function setSelectAllUnassigned(selected: boolean) {
    setSelectedPropertyIds(selected ? [...unassignedPropertyIds] : []);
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

  const description = estate
    ? formatLocationSubtitle(estate.city, estate.state, estate.country)
    : 'Estate details and assigned properties';

  return (
    <EstatesAddonGate
      title={estate?.name ?? 'Estate'}
      description={description}
      action={
        <Link href="/dashboard/properties/estates">
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4" />
            Back to estates
          </Button>
        </Link>
      }
    >
      {error ? (
        <div className="mb-5 rounded-2xl border border-rose-200/80 bg-rose-50/90 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
          {error}
        </div>
      ) : null}

      {isLoading ? (
        <Card className="rounded-2xl border-slate-200/80 dark:border-white/10">
          <CardBody>
            <p className="text-sm text-slate-500">Loading estate…</p>
          </CardBody>
        </Card>
      ) : estate ? (
        <PropertyEstateOverviewPanel
          estate={estate}
          onAssignProperties={() => setAssignOpen(true)}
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
            <div className="rounded-2xl border border-slate-200/80 dark:border-white/10">
              <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-3 py-2.5 dark:border-slate-700">
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    Select all
                  </p>
                  <p className="text-xs text-slate-500">
                    {selectedPropertyIds.length} of{' '}
                    {unassignedProperties.length} selected
                  </p>
                </div>
                <Switch
                  id="estate-assign-select-all"
                  checked={allUnassignedSelected}
                  aria-label="Select all properties"
                  onChange={setSelectAllUnassigned}
                />
              </div>
              <div className="max-h-64 space-y-1 overflow-y-auto p-2">
                {unassignedProperties.map((property) => {
                  const switchId = `estate-assign-${property.id}`;
                  const checked = selectedPropertyIds.includes(property.id);
                  return (
                    <div
                      key={property.id}
                      className="flex items-center justify-between gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    >
                      <label
                        htmlFor={switchId}
                        className="min-w-0 flex-1 cursor-pointer"
                      >
                        <span className="block truncate font-medium text-slate-900 dark:text-slate-100">
                          {property.name}
                        </span>
                        <span className="text-xs text-slate-500">
                          {[property.propertyCode, property.city]
                            .filter(Boolean)
                            .join(' · ') || 'No code or city'}
                        </span>
                      </label>
                      <Switch
                        id={switchId}
                        checked={checked}
                        aria-label={`Assign ${property.name}`}
                        onChange={(on) => setPropertySelected(property.id, on)}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setAssignOpen(false);
                setSelectedPropertyIds([]);
              }}
            >
              Cancel
            </Button>
            <Button
              disabled={
                selectedPropertyIds.length === 0 || assignProperties.isPending
              }
              onClick={handleAssign}
            >
              {assignProperties.isPending ? 'Assigning…' : 'Assign selected'}
            </Button>
          </div>
        </div>
      </Dialog>
    </EstatesAddonGate>
  );
}
