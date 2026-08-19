'use client';

import {
  downloadPropertyOwnershipDocument,
  usePropertyOwnershipDocuments,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { Button, Card, CardBody, CardHeader } from '@saas/ui';
import { Download, FileText } from 'lucide-react';
import { useState } from 'react';

function formatFileSize(bytes: number | null | undefined) {
  if (!bytes) return null;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function PropertyOwnershipDocumentsPanel({
  propertyId,
  ownerId,
  contactId,
  requestId,
  title = 'Ownership documents',
  description = 'Supporting documents uploaded during allocation or transfer.',
  emptyMessage = 'No documents uploaded for this property yet.',
}: {
  propertyId?: string;
  ownerId?: string;
  contactId?: string;
  requestId?: string;
  title?: string;
  description?: string;
  emptyMessage?: string;
}) {
  const { data, isLoading } = usePropertyOwnershipDocuments({
    propertyId,
    ownerId,
    contactId,
    requestId,
  });
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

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

  const documents = data?.documents ?? [];

  return (
    <Card>
      <CardHeader title={title} description={description} />
      <CardBody className="space-y-3">
        {error ? (
          <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </div>
        ) : null}

        {isLoading ? (
          <p className="text-sm text-slate-500">Loading documents…</p>
        ) : !documents.length ? (
          <p className="text-sm text-slate-500">{emptyMessage}</p>
        ) : (
          <div className="space-y-2">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3 py-2.5 dark:border-slate-700"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-500/10 text-brand-600">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {doc.documentLabel}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {doc.fileName}
                      {formatFileSize(doc.fileSize)
                        ? ` · ${formatFileSize(doc.fileSize)}`
                        : ''}
                      {' · '}
                      {new Date(doc.createdAt).toLocaleDateString()}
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
