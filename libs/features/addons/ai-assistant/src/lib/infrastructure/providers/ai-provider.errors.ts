import {
  HttpException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';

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
  const lower = raw.toLowerCase();

  if (
    lower.includes('insufficient_quota') ||
    lower.includes('exceeded your current quota')
  ) {
    return 'The AI provider billing quota is exhausted. Add credits for the active provider and try again.';
  }

  if (
    lower.includes('invalid_api_key') ||
    lower.includes('incorrect api key') ||
    lower.includes('api key not valid') ||
    /\(401\)/.test(raw)
  ) {
    return 'The AI provider API key is invalid. Update the key in .env and restart the API.';
  }

  if (lower.includes('rate_limit') || /\(429\)/.test(raw)) {
    return 'The AI provider rate-limited this request. Wait a moment and try again.';
  }

  if (
    (lower.includes('model') && /\(404\)/.test(raw)) ||
    lower.includes('does not exist') ||
    lower.includes('model_not_found')
  ) {
    return 'The configured AI model is not available for this API key. Check AI settings.';
  }

  if (lower.includes('not configured')) {
    return raw;
  }

  return 'The AI provider is unavailable. Check API keys, billing, and try again.';
}
