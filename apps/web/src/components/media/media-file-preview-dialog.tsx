'use client';

import type { HrEmployeeMediaFileDto } from '@saas/types';
import { Button, Dialog } from '@saas/ui';
import { Download } from 'lucide-react';
import {
  downloadMediaFile,
  formatMediaDisplayName,
  getMediaPreviewUrl,
} from '../../lib/media-file-open';

export function MediaFilePreviewDialog({
  file,
  onClose,
}: {
  file: HrEmployeeMediaFileDto | null;
  onClose: () => void;
}) {
  if (!file?.url) {
    return null;
  }

  const previewUrl = getMediaPreviewUrl(file);
  const title = formatMediaDisplayName(
    file.fileName,
    file.fileCategory,
    file.mimeType,
  );
  const isPdf =
    file.fileCategory === 'pdf' ||
    file.mimeType === 'application/pdf' ||
    file.fileName.toLowerCase().endsWith('.pdf');
  const isImage =
    file.fileCategory === 'image' ||
    file.mimeType?.startsWith('image/') ||
    /\.(png|jpe?g|webp|gif)$/i.test(file.fileName);

  if (!previewUrl) {
    return null;
  }

  return (
    <Dialog
      open={Boolean(file)}
      onClose={onClose}
      title={title}
      size="xl"
      className="max-w-5xl"
    >
      <div className="space-y-4">
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-950/40">
          {isImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewUrl}
              alt={title}
              className="mx-auto max-h-[70vh] w-full object-contain"
            />
          ) : isPdf ? (
            <iframe
              src={previewUrl}
              title={title}
              className="h-[70vh] w-full bg-white"
            />
          ) : null}
        </div>
        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              void downloadMediaFile(
                file.url!,
                file.fileName,
                file.fileCategory,
                file.mimeType,
              )
            }
          >
            <Download className="h-4 w-4" />
            Download
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
