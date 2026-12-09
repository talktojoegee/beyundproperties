'use client';

import { ApiError } from '@saas/api-client';
import {
  TenantPortalDocumentDto,
  TenantPortalDocumentFileDto,
} from '@saas/types';
import { Download, Eye } from 'lucide-react';
import { useState } from 'react';
import {
  useTenantPortalDocumentFile,
  useTenantPortalDocumentPage,
} from '../../lib/tenant-portal';
import { PortalFileModal, RecordNumber } from './portal-file-modal';
import { openPortalFile } from './portal-file';
import {
  LedgerCard,
  RowAction,
  SerialCell,
  SerialHead,
  StatusPill,
  SummaryCards,
  ledgerTableClass,
  ledgerView,
  useLedgerControls,
} from './portal-ledger';

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatWhen(value: string) {
  return new Date(value).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function documentCode(id: string) {
  return `DOC-${id.replace(/-/g, '').slice(-6).toUpperCase()}`;
}

function fileKind(mimeType: string) {
  if (mimeType === 'application/pdf') return 'PDF';
  if (mimeType.startsWith('image/')) return 'Image';
  if (mimeType.includes('word') || mimeType.includes('document')) return 'Word';
  if (mimeType.includes('sheet') || mimeType.includes('excel'))
    return 'Spreadsheet';
  const subtype = mimeType.split('/')[1];
  return subtype ? subtype.toUpperCase() : 'File';
}

export function TenantPortalDocumentsPage() {
  const controls = useLedgerControls();
  const documents = useTenantPortalDocumentPage(controls);
  const file = useTenantPortalDocumentFile();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<{
    title: string;
    file: TenantPortalDocumentFileDto;
  } | null>(null);
  const rows = documents.data?.items ?? [];
  const summary = documents.data?.summary;
  const view = ledgerView(
    documents.data?.page ?? controls.page,
    controls.pageSize,
    documents.data?.total ?? 0,
  );

  async function open(
    document: TenantPortalDocumentDto,
    mode: 'view' | 'download',
  ) {
    setError(null);
    setBusy(`${document.id}:${mode}`);
    try {
      const payload = await file.mutateAsync(document.id);
      if (mode === 'download') {
        openPortalFile(payload, 'download');
      } else {
        setPreview({ title: documentCode(document.id), file: payload });
      }
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : 'This document could not be opened.',
      );
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="min-w-0 space-y-4">
      <SummaryCards
        items={[
          {
            label: 'Documents',
            value: String(summary?.count ?? 0),
            hint: 'Shared for this tenancy',
          },
          {
            label: 'PDFs',
            value: String(summary?.pdfCount ?? 0),
            hint: 'Lease and statement files',
          },
          {
            label: 'Images',
            value: String(summary?.imageCount ?? 0),
            hint: 'Photos and scans',
          },
          {
            label: 'Latest',
            value: summary?.latestCreatedAt
              ? formatWhen(summary.latestCreatedAt)
              : '—',
            hint: summary?.latestCreatedAt ? 'Most recent file' : 'None yet',
          },
        ]}
      />
      {error ? (
        <p className="rounded-2xl bg-orange-soft px-4 py-3 text-sm text-orange-deep">
          {error}
        </p>
      ) : null}
      <LedgerCard
        title="Documents"
        lede="Files shared for your tenancy. You can view or download them. Your property manager keeps the originals."
        controls={controls}
        view={view}
        statusOptions={[
          { value: '', label: 'File type' },
          { value: 'pdf', label: 'PDF' },
          { value: 'image', label: 'Image' },
          { value: 'other', label: 'Other' },
        ]}
        mobile={
          documents.isLoading ? (
            <p className="px-4 py-8 text-center text-sm text-muted">
              Loading documents…
            </p>
          ) : rows.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted">
              No documents match these filters.
            </p>
          ) : (
            <ul>
              {rows.map((document, index) => (
                <li
                  key={document.id}
                  className="border-t border-line px-4 py-4"
                >
                  <p className="text-xs text-muted">
                    S/N {view.rangeStart + index}
                  </p>
                  <p className="truncate font-semibold text-ink">
                    {document.title}
                  </p>
                  <div className="truncate text-sm text-muted">
                    <RecordNumber
                      disabled={busy !== null}
                      onClick={() => open(document, 'view')}
                    >
                      {documentCode(document.id)}
                    </RecordNumber>
                    <span> · {document.fileName}</span>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <StatusPill tone="muted">
                      {fileKind(document.mimeType)}
                    </StatusPill>
                    <div className="flex gap-2">
                      <RowAction
                        label="View document"
                        disabled={busy !== null}
                        onClick={() => open(document, 'view')}
                      >
                        <Eye className="size-4" />
                      </RowAction>
                      <RowAction
                        label="Download document"
                        disabled={busy !== null}
                        onClick={() => open(document, 'download')}
                      >
                        <Download className="size-4" />
                      </RowAction>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )
        }
      >
        <table className={ledgerTableClass()}>
          <thead>
            <tr className="text-xs tracking-wide text-muted uppercase">
              <SerialHead />
              <th className="px-3 py-3 font-medium">Document</th>
              <th className="px-3 py-3 font-medium">File</th>
              <th className="px-3 py-3 font-medium">Type</th>
              <th className="px-3 py-3 font-medium">Size</th>
              <th className="px-3 py-3 font-medium">Shared</th>
              <th className="px-5 py-3 font-medium">Action</th>
            </tr>
          </thead>
          <tbody>
            {documents.isLoading ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-5 py-10 text-center text-sm text-muted"
                >
                  Loading documents…
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-5 py-10 text-center text-sm text-muted"
                >
                  No documents match these filters.
                </td>
              </tr>
            ) : (
              rows.map((document, index) => (
                <tr key={document.id} className="border-t border-line">
                  <SerialCell value={view.rangeStart + index} />
                  <td className="px-3 py-3.5">
                    <p className="font-semibold text-ink">{document.title}</p>
                    <RecordNumber
                      disabled={busy !== null}
                      onClick={() => open(document, 'view')}
                    >
                      {documentCode(document.id)}
                    </RecordNumber>
                  </td>
                  <td className="max-w-[16rem] truncate px-3 py-3.5 text-ink-soft">
                    {document.fileName}
                  </td>
                  <td className="px-3 py-3.5">
                    <StatusPill tone="muted">
                      {fileKind(document.mimeType)}
                    </StatusPill>
                  </td>
                  <td className="px-3 py-3.5 text-ink-soft">
                    {formatSize(document.fileSize)}
                  </td>
                  <td className="px-3 py-3.5 text-ink-soft">
                    {formatWhen(document.createdAt)}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex gap-2">
                      <RowAction
                        label="View document"
                        disabled={busy !== null}
                        onClick={() => open(document, 'view')}
                      >
                        <Eye className="size-4" />
                      </RowAction>
                      <RowAction
                        label="Download document"
                        disabled={busy !== null}
                        onClick={() => open(document, 'download')}
                      >
                        <Download className="size-4" />
                      </RowAction>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </LedgerCard>
      {preview ? (
        <PortalFileModal
          title={preview.title}
          payload={preview.file}
          onClose={() => setPreview(null)}
        />
      ) : null}
    </div>
  );
}
