import type { MediaFileCategory } from '@saas/types';
import { cn } from '@saas/ui';
import {
  File,
  FileImage,
  FileSpreadsheet,
  FileText,
  Lock,
  Presentation,
} from 'lucide-react';
import { resolveApiAssetUrl } from './property-utils';
import { formatMediaDisplayName } from './media-file-open';

export function getMediaUnlockTokenKey(scopeId = 'tenant') {
  return `media-unlock:${scopeId}`;
}

export function readMediaUnlockToken(scopeId = 'tenant') {
  if (typeof window === 'undefined') {
    return undefined;
  }
  return sessionStorage.getItem(getMediaUnlockTokenKey(scopeId)) ?? undefined;
}

export function writeMediaUnlockToken(scopeId: string, token: string) {
  if (typeof window === 'undefined') {
    return;
  }
  sessionStorage.setItem(getMediaUnlockTokenKey(scopeId), token);
}

export function MediaFileThumbnail({
  fileName,
  fileCategory,
  mimeType,
  url,
  isLocked,
  isUnlocked,
  compact = false,
}: {
  fileName: string;
  fileCategory: MediaFileCategory;
  mimeType?: string | null;
  url?: string | null;
  isLocked?: boolean;
  isUnlocked?: boolean;
  compact?: boolean;
}) {
  const locked = Boolean(isLocked && !isUnlocked);
  const displayName = formatMediaDisplayName(fileName, fileCategory, mimeType);
  const isImage =
    fileCategory === 'image' ||
    mimeType?.startsWith('image/') ||
    /\.(png|jpe?g|webp|gif)$/i.test(fileName);

  const iconClass = compact ? 'h-5 w-5' : 'h-8 w-8';

  if (locked) {
    return (
      <div
        className={cn(
          'flex items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-slate-800',
          compact ? 'h-10 w-10' : 'h-14 w-14',
        )}
      >
        <Lock className={iconClass} />
      </div>
    );
  }

  if (isImage && url) {
    const src = resolveApiAssetUrl(url);
    return (
      <div
        className={cn(
          'overflow-hidden rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800',
          compact ? 'h-10 w-10' : 'h-14 w-14',
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={displayName}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  const Icon = categoryIcon(fileCategory);

  return (
    <div
      className={cn(
        'flex items-center justify-center rounded-lg border',
        categoryStyles(fileCategory),
        compact ? 'h-10 w-10' : 'h-14 w-14',
      )}
    >
      <Icon className={iconClass} />
    </div>
  );
}

function categoryIcon(category: MediaFileCategory) {
  switch (category) {
    case 'image':
      return FileImage;
    case 'pdf':
    case 'document':
      return FileText;
    case 'spreadsheet':
      return FileSpreadsheet;
    case 'presentation':
      return Presentation;
    default:
      return File;
  }
}

function categoryStyles(category: MediaFileCategory) {
  switch (category) {
    case 'image':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300';
    case 'pdf':
      return 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300';
    case 'document':
      return 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-300';
    case 'spreadsheet':
      return 'border-green-200 bg-green-50 text-green-700 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300';
    case 'presentation':
      return 'border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-900 dark:bg-orange-950/40 dark:text-orange-300';
    default:
      return 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300';
  }
}

export function formatFileSize(bytes: number | null | undefined) {
  if (!bytes) {
    return '—';
  }
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
