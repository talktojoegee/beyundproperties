import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import {
  sanitizeUserErrorDetails,
  sanitizeUserErrorMessage,
} from '@saas/types';
import * as Sentry from '@sentry/nestjs';
import { Request, Response } from 'express';
import { applySentryRequestContext } from '../sentry/sentry-request-context';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<
      Request & {
        user?: { userId?: string; tenantId?: string; tenantSlug?: string };
      }
    >();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const exceptionResponse =
      exception instanceof HttpException ? exception.getResponse() : null;

    let code = 'INTERNAL_ERROR';
    let message = 'An unexpected error occurred';
    let details: Array<{ field?: string; message: string }> | undefined;
    let rawMessage = message;

    if (typeof exceptionResponse === 'string') {
      rawMessage = exceptionResponse;
      message = exceptionResponse;
      code = this.statusToCode(status);
    } else if (
      exceptionResponse &&
      typeof exceptionResponse === 'object' &&
      'message' in exceptionResponse
    ) {
      const payload = exceptionResponse as {
        message?: string | string[];
        error?: string;
        details?: Array<{ field?: string; message: string }>;
      };

      rawMessage = Array.isArray(payload.message)
        ? payload.message.join(', ')
        : (payload.message ?? message);
      message = rawMessage;
      code = payload.error ?? this.statusToCode(status);
      details = payload.details;
    } else if (exception instanceof Error && exception.message) {
      rawMessage = exception.message;
      message = exception.message;
    }

    if (
      status >= HttpStatus.INTERNAL_SERVER_ERROR &&
      exception instanceof Error &&
      !(exception instanceof HttpException)
    ) {
      this.logger.error(
        'Unhandled server error',
        exception.stack ?? rawMessage,
      );
      message = sanitizeUserErrorMessage(undefined, {
        fallback: 'Something went wrong. Please try again.',
        httpStatus: status,
      });
    } else {
      message = sanitizeUserErrorMessage(message, {
        fallback:
          status >= HttpStatus.INTERNAL_SERVER_ERROR
            ? 'Something went wrong. Please try again.'
            : 'Request could not be completed. Please try again.',
        httpStatus: status,
      });
    }

    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      applySentryRequestContext(request);
      Sentry.captureException(
        exception instanceof Error
          ? exception
          : new Error(rawMessage || 'Unhandled server error'),
      );
      void Sentry.flush(2000);
    }

    if (details?.length) {
      details = sanitizeUserErrorDetails(details, message);
    }

    response.status(status).json({
      success: false,
      error: {
        code,
        message,
        ...(details ? { details } : {}),
      },
      timestamp: new Date().toISOString(),
    });
  }

  private statusToCode(status: number): string {
    const map: Record<number, string> = {
      400: 'BAD_REQUEST',
      401: 'UNAUTHORIZED',
      403: 'FORBIDDEN',
      404: 'NOT_FOUND',
      409: 'CONFLICT',
      422: 'VALIDATION_ERROR',
      429: 'TOO_MANY_REQUESTS',
      502: 'BAD_GATEWAY',
    };
    return map[status] ?? 'INTERNAL_ERROR';
  }
}
