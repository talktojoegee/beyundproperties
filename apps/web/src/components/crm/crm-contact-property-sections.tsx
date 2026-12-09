'use client';

import {
  downloadPropertyOwnershipDocument,
  useContactOwnedProperties,
  useContactOwnershipDocuments,
  useHasPropertiesAddon,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Table,
  Td,
  Th,
} from '@saas/ui';
import { Download, FileText } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { propertyHref } from '../../lib/property-utils';

export function CrmContactOwnedPropertiesPanel({
  contactId,
}: {
  contactId: string;
}) {
  const { hasProperties } = useHasPropertiesAddon();
  const { data, isLoading } = useContactOwnedProperties(
    contactId,
    hasProperties,
  );

  if (!hasProperties) {
    return null;
  }

  return (
    <Card>
      <CardHeader
        title="Owned properties"
        description="Properties this contact owns through approved allocations."
      />
      <CardBody>
        {isLoading ? (
          <p className="text-sm text-slate-500">Loading properties…</p>
        ) : !data?.properties.length ? (
          <p className="text-sm text-slate-500">No property ownership yet.</p>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Property</Th>
                <Th>Location</Th>
                <Th>Share</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody>
              {data.properties.map((property) => (
                <tr key={`${property.propertyId}-${property.ownerId}`}>
                  <Td>
                    <Link
                      href={propertyHref({ id: property.propertyId })}
                      className="font-medium text-brand-600 hover:underline"
                    >
                      {property.propertyName}
                    </Link>
                    {property.propertyCode ? (
                      <div className="text-xs text-slate-500">
                        {property.propertyCode}
                      </div>
                    ) : null}
                  </Td>
                  <Td>
                    {[property.city, property.state]
                      .filter(Boolean)
                      .join(', ') || '—'}
                  </Td>
                  <Td>
                    <Badge tone="brand">{property.ownershipPct}%</Badge>
                  </Td>
                  <Td className="capitalize">{property.status}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </CardBody>
    </Card>
  );
}

export function CrmContactOwnershipDocumentsPanel({
  contactId,
}: {
  contactId: string;
}) {
  const { hasProperties } = useHasPropertiesAddon();
  const { data, isLoading } = useContactOwnershipDocuments(
    contactId,
    hasProperties,
  );
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!hasProperties) {
    return null;
  }

  async function handleDownload(documentId: string, fileName: string) {
    setDownloadingId(documentId);
    setError(null);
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

  return (
    <Card>
      <CardHeader
        title="Ownership documents"
        description="Supporting documents from property allocation requests."
      />
      <CardBody className="space-y-3">
        {error ? (
          <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </div>
        ) : null}
        {isLoading ? (
          <p className="text-sm text-slate-500">Loading documents…</p>
        ) : !data?.documents.length ? (
          <p className="text-sm text-slate-500">No ownership documents yet.</p>
        ) : (
          <div className="space-y-2">
            {data.documents.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <FileText className="h-4 w-4 shrink-0 text-slate-400" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {doc.documentLabel}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {doc.fileName}
                    </p>
                  </div>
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
              </div>
            ))}
          </div>
        )}
      </CardBody>
    </Card>
  );
}
