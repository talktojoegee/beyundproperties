import { ApiError } from '@saas/api-client';
import { sanitizeUserErrorMessage } from '@saas/types';
import type { WorkflowAttachmentDto } from '@saas/types';

export function workflowErrorMessage(
  error: unknown,
  fallback = 'Please try again.',
) {
  if (error instanceof ApiError) {
    return sanitizeUserErrorMessage(error.message, {
      fallback,
      httpStatus: error.status,
    });
  }
  if (error instanceof Error) {
    return sanitizeUserErrorMessage(error.message, { fallback });
  }
  return fallback;
}

export function resolveWorkflowAttachmentUrl(filePath: string): string {
  if (filePath.startsWith('http')) {
    return filePath;
  }

  const apiBase =
    process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:3002/api/v1';
  const relative = filePath.replace(/\\/g, '/').replace(/^\/?uploads\//, '');

  return `${apiBase}/uploads/${relative}`;
}

export function formatWorkflowFileSize(bytes: number | null | undefined) {
  if (!bytes) return 'Unknown size';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function shouldPreviewWorkflowAttachment(
  attachment: WorkflowAttachmentDto,
) {
  const mime = attachment.mimeType?.toLowerCase() ?? '';
  if (mime.startsWith('image/') || mime === 'application/pdf') {
    return true;
  }

  const name = attachment.fileName.toLowerCase();
  return /\.(png|jpe?g|webp|gif|pdf)$/i.test(name);
}

export async function downloadWorkflowAttachment(
  attachment: WorkflowAttachmentDto,
) {
  const url = resolveWorkflowAttachmentUrl(attachment.filePath);

  try {
    const response = await fetch(url, { credentials: 'include' });
    if (!response.ok) {
      throw new Error('Download failed');
    }
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = attachment.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(objectUrl);
  } catch {
    const link = document.createElement('a');
    link.href = url;
    link.download = attachment.fileName;
    link.target = '_blank';
    link.rel = 'noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}
