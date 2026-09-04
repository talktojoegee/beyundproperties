import {
  HttpException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { sanitizeUserErrorMessage } from '@saas/types';

export function toAiProviderUnavailableException(
  error: unknown,
  logger: Logger,
): HttpException {
  if (error instanceof HttpException) {
    return error;
  }

  const raw = error instanceof Error ? error.message : String(error);
  logger.error(raw);
  return new ServiceUnavailableException(mapAiProviderError(raw));
}

export function mapAiProviderError(raw: string): string {
  return sanitizeUserErrorMessage(raw, {
    fallback: 'The AI assistant is temporarily unavailable. Please try again.',
  });
}
