'use client';

import { ApiError } from '@saas/api-client';
import {
  useDeleteResidentDocument,
  useResidentDocuments,
  useUploadResidentDocument,
} from '@saas/hooks';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  Input,
  notifyTransactionError,
  notifyTransactionSuccess,
} from '@saas/ui';
import { FileText, Trash2 } from 'lucide-react';
import { FormEvent, useState } from 'react';

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function TenantDocumentsCard({ residentId }: { residentId: string }) {
  const documents = useResidentDocuments(residentId);
  const upload = useUploadResidentDocument();
  const remove = useDeleteResidentDocument();
  const [title, setTitle] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [formKey, setFormKey] = useState(0);

  async function handleUpload(event: FormEvent) {
    event.preventDefault();
    if (!file) {
      notifyTransactionError('Choose a PDF or image to upload');
      return;
    }
    try {
      await upload.mutateAsync({
        residentId,
        file,
        title: title.trim() || undefined,
      });
      setTitle('');
      setFile(null);
      setFormKey((current) => current + 1);
      notifyTransactionSuccess(
        'Document uploaded',
        'The tenant can view and download it from their portal.',
      );
    } catch (error) {
      notifyTransactionError(
        'Could not upload document',
        error instanceof ApiError ? error.message : undefined,
      );
    }
  }

  async function handleDelete(documentId: string, label: string) {
    try {
      await remove.mutateAsync({ residentId, documentId });
      notifyTransactionSuccess(`${label} removed`);
    } catch (error) {
      notifyTransactionError(
        'Could not remove document',
        error instanceof ApiError ? error.message : undefined,
      );
    }
  }

  return (
    <Card>
      <CardHeader
        title="Documents"
        description="Files the tenant can view or download from the portal. They cannot edit or delete them."
      />
      <CardBody className="space-y-4">
        <form
          className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
          onSubmit={handleUpload}
        >
          <Input
            label="Title"
            value={title}
            placeholder="Tenancy agreement"
            onChange={(event) => setTitle(event.target.value)}
          />
          <label className="block text-sm">
            <span className="mb-1.5 block font-medium text-slate-700">
              File
            </span>
            <input
              key={formKey}
              type="file"
              accept="application/pdf,image/jpeg,image/png,image/webp,image/gif"
              className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-medium"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
          </label>
          <Button type="submit" disabled={upload.isPending || !file}>
            {upload.isPending ? 'Uploading' : 'Upload'}
          </Button>
        </form>

        {documents.isLoading ? (
          <p className="text-sm text-slate-500">Loading documents…</p>
        ) : null}

        {(documents.data ?? []).length === 0 && !documents.isLoading ? (
          <p className="text-sm text-slate-500">No documents uploaded yet.</p>
        ) : null}

        <ul className="divide-y divide-slate-100">
          {(documents.data ?? []).map((document) => (
            <li
              key={document.id}
              className="flex items-center gap-3 py-3 text-sm"
            >
              <FileText className="h-4 w-4 shrink-0 text-slate-400" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-slate-900">
                  {document.title}
                </p>
                <p className="truncate text-xs text-slate-500">
                  {document.fileName} · {formatSize(document.fileSize)}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={remove.isPending}
                onClick={() => handleDelete(document.id, document.title)}
              >
                <Trash2 className="h-4 w-4" />
                Remove
              </Button>
            </li>
          ))}
        </ul>
      </CardBody>
    </Card>
  );
}
