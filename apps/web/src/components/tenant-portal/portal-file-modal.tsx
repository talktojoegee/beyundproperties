'use client';

import { TenantPortalDocumentFileDto } from '@saas/types';
import { X } from 'lucide-react';
import { ReactNode, useEffect, useMemo } from 'react';
import { portalFileObjectUrl } from './portal-file';

export function PortalFileModal({
  title,
  payload,
  onClose,
}: {
  title: string;
  payload: TenantPortalDocumentFileDto;
  onClose: () => void;
}) {
  const url = useMemo(() => portalFileObjectUrl(payload), [payload]);

  useEffect(() => () => URL.revokeObjectURL(url), [url]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const pdf =
    payload.mimeType === 'application/pdf' ||
    payload.fileName.toLowerCase().endsWith('.pdf');
  const image = payload.mimeType.startsWith('image/');

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-3 sm:items-center"
      role="presentation"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-[28px] border border-line bg-paper shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
          <p className="min-w-0 truncate font-semibold text-ink">{title}</p>
          <button
            type="button"
            onClick={onClose}
            className="grid size-9 shrink-0 place-items-center rounded-full bg-cream text-ink"
            aria-label="Close preview"
          >
            <X className="size-4" />
          </button>
        </header>
        <div className="min-h-[50vh] flex-1 bg-cream">
          {pdf ? (
            <iframe
              title={title}
              src={url}
              className="h-[75vh] w-full bg-paper"
            />
          ) : image ? (
            <img
              src={url}
              alt=""
              className="mx-auto max-h-[75vh] object-contain"
            />
          ) : (
            <p className="px-6 py-16 text-center text-sm text-muted">
              This file cannot be shown here. Use Download to save it.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export function RecordNumber({
  children,
  disabled,
  onClick,
}: {
  children: ReactNode;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="text-left font-semibold text-orange underline-offset-2 hover:underline disabled:opacity-50"
    >
      {children}
    </button>
  );
}
