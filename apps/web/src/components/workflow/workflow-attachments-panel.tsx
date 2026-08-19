'use client';

import type { WorkflowAttachmentDto } from '@saas/types';
import { Button, Card, CardBody, CardHeader, Dialog } from '@saas/ui';
import {
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  ImageIcon,
  Paperclip,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  downloadWorkflowAttachment,
  formatWorkflowFileSize,
  resolveWorkflowAttachmentUrl,
  shouldPreviewWorkflowAttachment,
} from './workflow-utils';

function attachmentIcon(attachment: WorkflowAttachmentDto) {
  const mime = attachment.mimeType?.toLowerCase() ?? '';
  const name = attachment.fileName.toLowerCase();

  if (mime.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/i.test(name)) {
    return <ImageIcon className="h-5 w-5 text-violet-500" />;
  }
  if (
    mime.includes('spreadsheet') ||
    mime.includes('excel') ||
    /\.(xls|xlsx|csv)$/i.test(name)
  ) {
    return <FileSpreadsheet className="h-5 w-5 text-emerald-500" />;
  }
  return <FileText className="h-5 w-5 text-brand-500" />;
}

function sortAttachmentsDesc(attachments: WorkflowAttachmentDto[]) {
  return [...attachments].sort(
    (left, right) =>
      new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime(),
  );
}

export function WorkflowAttachmentsPanel({
  attachments,
}: {
  attachments: WorkflowAttachmentDto[];
}) {
  const sortedAttachments = useMemo(
    () => sortAttachmentsDesc(attachments),
    [attachments],
  );
  const [previewAttachment, setPreviewAttachment] =
    useState<WorkflowAttachmentDto | null>(null);

  if (sortedAttachments.length === 0) {
    return null;
  }

  const previewUrl = previewAttachment
    ? resolveWorkflowAttachmentUrl(previewAttachment.filePath)
    : null;
  const previewIsPdf =
    previewAttachment?.mimeType === 'application/pdf' ||
    previewAttachment?.fileName.toLowerCase().endsWith('.pdf');
  const previewIsImage =
    previewAttachment?.mimeType?.startsWith('image/') ||
    /\.(png|jpe?g|webp|gif)$/i.test(previewAttachment?.fileName ?? '');

  return (
    <>
      <Card>
        <CardHeader
          title="Attachments"
          description={`${sortedAttachments.length} file${sortedAttachments.length === 1 ? '' : 's'}`}
        />
        <CardBody>
          <ul className="space-y-3">
            {sortedAttachments.map((attachment) => {
              const canPreview = shouldPreviewWorkflowAttachment(attachment);

              return (
                <li
                  key={attachment.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/40"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white shadow-sm dark:bg-slate-900">
                      {attachmentIcon(attachment)}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900 dark:text-slate-100">
                        {attachment.fileName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatWorkflowFileSize(attachment.fileSize)}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {canPreview ? (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => setPreviewAttachment(attachment)}
                      >
                        <Eye className="h-4 w-4" />
                        Preview
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        void downloadWorkflowAttachment(attachment)
                      }
                    >
                      <Download className="h-4 w-4" />
                      Download
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </CardBody>
      </Card>

      <Dialog
        open={Boolean(previewAttachment)}
        onClose={() => setPreviewAttachment(null)}
        title={previewAttachment?.fileName ?? 'Attachment preview'}
        size="xl"
        className="max-w-5xl"
      >
        {previewAttachment && previewUrl ? (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-950/40">
              {previewIsImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewUrl}
                  alt={previewAttachment.fileName}
                  className="mx-auto max-h-[70vh] w-full object-contain"
                />
              ) : previewIsPdf ? (
                <iframe
                  src={previewUrl}
                  title={previewAttachment.fileName}
                  className="h-[70vh] w-full bg-white"
                />
              ) : (
                <div className="flex flex-col items-center gap-3 px-6 py-16 text-center text-slate-500">
                  <Paperclip className="h-8 w-8" />
                  <p className="text-sm">
                    Preview is not available for this file type.
                  </p>
                </div>
              )}
            </div>
            <div className="flex justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  void downloadWorkflowAttachment(previewAttachment)
                }
              >
                <Download className="h-4 w-4" />
                Download
              </Button>
            </div>
          </div>
        ) : null}
      </Dialog>
    </>
  );
}
