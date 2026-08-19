'use client';

import type { HrEmployeeMediaFileDto } from '@saas/types';
import { Tooltip, cn } from '@saas/ui';
import {
  downloadMediaFile,
  formatMediaDisplayName,
  shouldPreviewMediaFile,
} from '../../lib/media-file-open';

const truncateClass =
  'block min-w-0 max-w-full truncate whitespace-nowrap';

export function MediaFileName({
  file,
  onPreview,
  onUnlock,
  className,
}: {
  file: HrEmployeeMediaFileDto;
  onPreview: (file: HrEmployeeMediaFileDto) => void;
  onUnlock: (file: HrEmployeeMediaFileDto) => void;
  className?: string;
}) {
  const displayName = formatMediaDisplayName(
    file.fileName,
    file.fileCategory,
    file.mimeType,
  );

  if (file.isLocked && !file.isUnlocked) {
    return (
      <Tooltip content={displayName}>
        <button
          type="button"
          className={cn(
            truncateClass,
            'text-left font-medium text-slate-700 hover:text-brand-600 dark:text-slate-200',
            className,
          )}
          onClick={() => onUnlock(file)}
        >
          {displayName}
        </button>
      </Tooltip>
    );
  }

  if (!file.url) {
    return (
      <Tooltip content={displayName}>
        <span
          className={cn(
            truncateClass,
            'font-medium text-slate-900 dark:text-slate-100',
            className,
          )}
        >
          {displayName}
        </span>
      </Tooltip>
    );
  }

  return (
    <Tooltip content={displayName}>
      <button
        type="button"
        className={cn(
          truncateClass,
          'text-left font-medium text-brand-600 hover:text-brand-700',
          className,
        )}
        onClick={() => {
          if (shouldPreviewMediaFile(file)) {
            onPreview(file);
            return;
          }
          void downloadMediaFile(
            file.url!,
            file.fileName,
            file.fileCategory,
            file.mimeType,
          );
        }}
      >
        {displayName}
      </button>
    </Tooltip>
  );
}
