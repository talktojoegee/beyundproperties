import type { HrEmployeeMediaFileDto, MediaFileCategory } from '@saas/types';
import { resolveApiAssetUrl } from './property-utils';

const STORAGE_FILE_NAME_PATTERN = /^original-[a-f0-9]{32}(\.[^.]+)?$/i;
const UUID_FILE_NAME_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}(\.[^.]+)?$/i;

function extensionFromName(fileName: string) {
  const index = fileName.lastIndexOf('.');
  if (index <= 0) {
    return '';
  }
  return fileName.slice(index);
}

function labelForCategory(
  fileCategory?: MediaFileCategory,
  mimeType?: string | null,
  extension?: string,
) {
  const ext = (extension ?? '').toLowerCase();
  const mime = mimeType?.toLowerCase() ?? '';

  if (
    fileCategory === 'image' ||
    mime.startsWith('image/') ||
    ['.png', '.jpg', '.jpeg', '.webp', '.gif'].includes(ext)
  ) {
    return 'Image';
  }
  if (fileCategory === 'pdf' || mime === 'application/pdf' || ext === '.pdf') {
    return 'Document';
  }
  if (
    fileCategory === 'spreadsheet' ||
    mime.includes('spreadsheet') ||
    mime.includes('excel') ||
    mime === 'text/csv' ||
    ['.xls', '.xlsx', '.csv'].includes(ext)
  ) {
    return 'Spreadsheet';
  }
  if (
    fileCategory === 'presentation' ||
    mime.includes('presentation') ||
    ['.ppt', '.pptx'].includes(ext)
  ) {
    return 'Presentation';
  }
  if (
    fileCategory === 'document' ||
    mime.includes('word') ||
    ['.doc', '.docx'].includes(ext)
  ) {
    return 'Document';
  }
  return 'File';
}

export function formatMediaDisplayName(
  fileName: string,
  fileCategory?: MediaFileCategory,
  mimeType?: string | null,
) {
  const trimmed = fileName.trim();
  if (
    !STORAGE_FILE_NAME_PATTERN.test(trimmed) &&
    !UUID_FILE_NAME_PATTERN.test(trimmed)
  ) {
    return trimmed;
  }

  const extension = extensionFromName(trimmed);
  const label = labelForCategory(fileCategory, mimeType, extension);
  return extension ? `${label}${extension}` : label;
}

export function normalizeUploadDisplayName(displayName: string, file: File) {
  const trimmed = displayName.trim();
  if (!trimmed) {
    return trimmed;
  }

  const originalExtension = extensionFromName(file.name);
  if (!originalExtension) {
    return trimmed;
  }

  const hasExtension = extensionFromName(trimmed).length > 0;
  if (hasExtension) {
    return trimmed;
  }

  return `${trimmed}${originalExtension}`;
}

export function defaultUploadDisplayName(file: File) {
  return formatMediaDisplayName(file.name);
}

export function shouldPreviewMediaFile(file: HrEmployeeMediaFileDto) {
  if (file.fileCategory === 'image' || file.fileCategory === 'pdf') {
    return true;
  }

  const mime = file.mimeType?.toLowerCase() ?? '';
  if (mime.startsWith('image/') || mime === 'application/pdf') {
    return true;
  }

  const extension = extensionFromName(file.fileName).toLowerCase();
  return (
    ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.pdf'].includes(extension)
  );
}

export async function downloadMediaFile(
  url: string,
  fileName: string,
  fileCategory?: MediaFileCategory,
  mimeType?: string | null,
) {
  const resolved = resolveApiAssetUrl(url);
  const displayName = formatMediaDisplayName(fileName, fileCategory, mimeType);

  try {
    const response = await fetch(resolved, { credentials: 'include' });
    if (!response.ok) {
      throw new Error('Download failed');
    }
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = displayName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(objectUrl);
  } catch {
    const link = document.createElement('a');
    link.href = resolved;
    link.download = displayName;
    link.target = '_blank';
    link.rel = 'noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

export function getMediaPreviewUrl(file: HrEmployeeMediaFileDto) {
  return file.url ? resolveApiAssetUrl(file.url) : null;
}
