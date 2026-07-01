import { ApiError } from '@saas/api-client';

export function formatApiError(err: unknown, fallback: string): string {
  if (err instanceof ApiError) {
    if (err.details?.length) {
      return err.details.map((detail) => detail.message).join('. ');
    }
    return err.message;
  }

  if (err instanceof Error) {
    return err.message;
  }

  return fallback;
}
