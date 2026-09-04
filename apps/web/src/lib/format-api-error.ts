import { ApiError } from '@saas/api-client';
import { sanitizeUserErrorMessage } from '@saas/types';

export function formatApiError(err: unknown, fallback: string): string {
  if (err instanceof ApiError) {
    if (err.details?.length) {
      return err.details
        .map((detail) => sanitizeUserErrorMessage(detail.message, { fallback }))
        .join('. ');
    }

    return sanitizeUserErrorMessage(err.message, {
      fallback,
      httpStatus: err.status,
    });
  }

  if (err instanceof Error) {
    return sanitizeUserErrorMessage(err.message, { fallback });
  }

  return fallback;
}
