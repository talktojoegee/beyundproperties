'use client';

import type { WorkflowAttachmentDto } from '@saas/types';
import { Button, Label } from '@saas/ui';
import { Paperclip, X } from 'lucide-react';
import { useRef } from 'react';

function formatFileSize(bytes: number | null | undefined) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function WorkflowAttachmentField({
  pendingFiles,
  onPendingFilesChange,
  existingAttachments = [],
  onRemoveExisting,
  disabled = false,
  maxFiles = 10,
}: {
  pendingFiles: File[];
  onPendingFilesChange: (files: File[]) => void;
  existingAttachments?: WorkflowAttachmentDto[];
  onRemoveExisting?: (attachmentId: string) => void;
  disabled?: boolean;
  maxFiles?: number;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const totalCount = pendingFiles.length + existingAttachments.length;
  const remaining = Math.max(0, maxFiles - totalCount);

  function addFiles(fileList: FileList | null) {
    if (!fileList?.length || remaining <= 0) {
      return;
    }

    const next = [...pendingFiles];
    for (const file of Array.from(fileList)) {
      if (next.length + existingAttachments.length >= maxFiles) {
        break;
      }
      next.push(file);
    }
    onPendingFilesChange(next);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <Label>
          Attachments
          <span className="ml-1.5 text-xs font-normal text-slate-400">
            Optional
          </span>
        </Label>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={disabled || remaining <= 0}
          onClick={() => inputRef.current?.click()}
        >
          <Paperclip className="mr-1.5 h-4 w-4" />
          Add files
        </Button>
      </div>

      <input
        ref={inputRef}
        type="file"
        multiple
        className="hidden"
        disabled={disabled || remaining <= 0}
        accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx,.txt"
        onChange={(event) => addFiles(event.target.files)}
      />

      <p className="text-xs text-slate-500">
        PDF, images, Word, Excel, or text files up to 10 MB each.{' '}
        {remaining > 0
          ? `${remaining} more file${remaining === 1 ? '' : 's'} allowed.`
          : 'Attachment limit reached.'}
      </p>

      {existingAttachments.length > 0 ? (
        <ul className="space-y-2">
          {existingAttachments.map((attachment) => (
            <li
              key={attachment.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-800"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-slate-800 dark:text-slate-100">
                  {attachment.fileName}
                </p>
                <p className="text-xs text-slate-500">
                  {formatFileSize(attachment.fileSize)}
                </p>
              </div>
              {onRemoveExisting ? (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onRemoveExisting(attachment.id)}
                  className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50 dark:hover:bg-slate-800"
                  aria-label={`Remove ${attachment.fileName}`}
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}

      {pendingFiles.length > 0 ? (
        <ul className="space-y-2">
          {pendingFiles.map((file, index) => (
            <li
              key={`${file.name}-${file.size}-${index}`}
              className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-brand-200 bg-brand-50/40 px-3 py-2 text-sm dark:border-brand-900/40 dark:bg-brand-950/20"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-slate-800 dark:text-slate-100">
                  {file.name}
                </p>
                <p className="text-xs text-slate-500">{formatFileSize(file.size)}</p>
              </div>
              <button
                type="button"
                disabled={disabled}
                onClick={() =>
                  onPendingFilesChange(
                    pendingFiles.filter((_, fileIndex) => fileIndex !== index),
                  )
                }
                className="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-600 disabled:opacity-50 dark:hover:bg-slate-900"
                aria-label={`Remove ${file.name}`}
              >
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
