'use client';

import { useUnit } from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { Button, Card, CardBody } from '@saas/ui';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { PropertiesAddonGate } from '../../../../../../components/properties/properties-addon-gate';
import { UnitDetailView } from '../../../../../../components/properties/unit-detail-view';
import { buildingHref } from '../../../../../../lib/property-utils';
import { useCanonicalPropertyUrl } from '../../../../../../lib/use-canonical-property-url';

export default function UnitDetailPage() {
  const params = useParams<{ id: string; unitId: string }>();
  const { data: unit, isLoading, error } = useUnit(params.unitId);
  useCanonicalPropertyUrl(unit ? { slug: unit.propertySlug } : undefined);

  return (
    <PropertiesAddonGate
      title={unit ? `Unit ${unit.unitNumber}` : 'Unit'}
      description={
        unit ? `${unit.buildingName} · ${unit.propertyName}` : 'Unit details'
      }
      action={
        <Link
          href={
            unit ? buildingHref(unit.buildingId) : '/dashboard/properties/units'
          }
        >
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
        </Link>
      }
    >
      {isLoading ? (
        <Card>
          <CardBody>
            <p className="text-sm text-slate-500">Loading unit…</p>
          </CardBody>
        </Card>
      ) : error || !unit ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error instanceof ApiError ? error.message : 'Unit not found.'}
        </div>
      ) : (
        <UnitDetailView unit={unit} />
      )}
    </PropertiesAddonGate>
  );
}
