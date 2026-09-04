import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { applySentryRequestContext } from '@saas/backend-core';
import type { AuthenticatedUser } from '@saas/domain-identity';
import type { Request } from 'express';
import { Observable } from 'rxjs';

@Injectable()
export class SentryContextInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: AuthenticatedUser }>();
    applySentryRequestContext(request);
    return next.handle();
  }
}
