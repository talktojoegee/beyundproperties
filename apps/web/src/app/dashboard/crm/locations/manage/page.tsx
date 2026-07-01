'use client';

import { CrmLocationModalContent } from '../../../../../components/crm/crm-location-modal';
import { useCrmLocations, useDeleteCrmLocation } from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { PageHeader } from '@saas/navigation';
import { CrmLocationDto } from '@saas/types';
import {
  Badge,
  Button,
  Card,
  CardBody,
  Dialog,
  EmptyRow,
  Pagination,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
} from '@saas/ui';
import { Eye, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

type LocationModalMode = 'view' | 'edit';

export default function CrmLocationsManagePage() {
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [selectedLocation, setSelectedLocation] =
    useState<CrmLocationDto | null>(null);
  const [modalMode, setModalMode] = useState<LocationModalMode>('view');
  const limit = 20;

  const { data, isLoading } = useCrmLocations({ page, limit });
  const deleteLocation = useDeleteCrmLocation();

  const modalOpen = selectedLocation !== null;
  const modalTitle = useMemo(() => {
    if (!selectedLocation) return '';
    return modalMode === 'view'
      ? 'Location details'
      : `Edit ${selectedLocation.name}`;
  }, [modalMode, selectedLocation]);

  function openLocationModal(
    location: CrmLocationDto,
    mode: LocationModalMode = 'view',
  ) {
    setSelectedLocation(location);
    setModalMode(mode);
    setError(null);
  }

  function closeLocationModal() {
    setSelectedLocation(null);
    setModalMode('view');
  }

  function handleLocationUpdated(updated: CrmLocationDto) {
    setSelectedLocation(updated);
  }

  async function handleDelete(id: string, name: string) {
    if (!window.confirm(`Delete location "${name}"?`)) {
      return;
    }
    setError(null);
    try {
      await deleteLocation.mutateAsync(id);
      if (selectedLocation?.id === id) {
        closeLocationModal();
      }
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : 'Failed to delete location',
      );
    }
  }

  function formatAddress(location: {
    addressLine1: string | null;
    city: string | null;
    state: string | null;
    country: string | null;
  }) {
    return [
      location.addressLine1,
      location.city,
      location.state,
      location.country,
    ]
      .filter(Boolean)
      .join(', ');
  }

  return (
    <>
      <PageHeader
        title="Manage locations"
        description="Business locations"
        action={
          <Link href="/dashboard/crm/locations/new">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add location
            </Button>
          </Link>
        }
      />

      {error ? <p className="mb-4 text-sm text-red-600">{error}</p> : null}

      <Card>
        <CardBody className="p-0">
          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Location</Th>
                <Th>Code</Th>
                <Th>Address</Th>
                <Th>Contact</Th>
                <Th>Status</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={7} message="Loading locations…" />
              ) : (data?.data.length ?? 0) === 0 ? (
                <EmptyRow colSpan={7} message="No locations yet" />
              ) : (
                data?.data.map((location, index) => (
                  <tr key={location.id}>
                    <SerialTd index={index} page={page} pageSize={limit} />
                    <Td>
                      <button
                        type="button"
                        onClick={() => openLocationModal(location, 'view')}
                        className="flex items-center gap-2 text-left hover:text-brand-600"
                      >
                        <MapPin className="h-4 w-4 text-slate-400" />
                        <span className="font-medium text-slate-900">
                          {location.name}
                        </span>
                        {location.isDefault ? (
                          <Badge tone="blue">Default</Badge>
                        ) : null}
                      </button>
                    </Td>
                    <Td>{location.code ?? '—'}</Td>
                    <Td className="max-w-xs truncate">
                      {formatAddress(location) || '—'}
                    </Td>
                    <Td>
                      <div className="text-sm">
                        {location.phone ? <p>{location.phone}</p> : null}
                        {location.email ? (
                          <p className="text-slate-500">{location.email}</p>
                        ) : null}
                        {!location.phone && !location.email ? '—' : null}
                      </div>
                    </Td>
                    <Td>
                      <Badge tone={location.isActive ? 'green' : 'gray'}>
                        {location.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </Td>
                    <Td>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`View ${location.name}`}
                          onClick={() => openLocationModal(location, 'view')}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Edit ${location.name}`}
                          onClick={() => openLocationModal(location, 'edit')}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        {!location.isDefault ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={deleteLocation.isPending}
                            aria-label={`Delete ${location.name}`}
                            onClick={() =>
                              handleDelete(location.id, location.name)
                            }
                          >
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        ) : null}
                      </div>
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </CardBody>
      </Card>

      {data?.meta ? (
        <div className="mt-4">
          <Pagination
            page={data.meta.page}
            totalPages={data.meta.totalPages}
            onPageChange={setPage}
          />
        </div>
      ) : null}

      <Dialog
        open={modalOpen}
        onClose={closeLocationModal}
        title={modalTitle}
        description={
          modalMode === 'view'
            ? 'View location details used on invoices and stock operations'
            : 'Update location information'
        }
        size="lg"
      >
        {selectedLocation ? (
          <CrmLocationModalContent
            location={selectedLocation}
            mode={modalMode}
            onClose={closeLocationModal}
            onModeChange={setModalMode}
            onUpdated={handleLocationUpdated}
          />
        ) : null}
      </Dialog>
    </>
  );
}
