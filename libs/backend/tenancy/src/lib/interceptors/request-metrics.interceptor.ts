import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { PrismaService } from '@saas/database';
import { TenantContext } from '@saas/utils';
import { Request, Response } from 'express';
import { Observable, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';

const SKIP_EXACT = new Set(['/health', '/api/v1/health']);

@Injectable()
export class RequestMetricsInterceptor implements NestInterceptor {
  constructor(private readonly prisma: PrismaService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') {
      return next.handle();
    }

    const http = context.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();
    const path = this.normalizePath(req);

    if (this.shouldSkip(req, path)) {
      return next.handle();
    }

    const started = Date.now();
    return next.handle().pipe(
      tap(() => {
        this.record(req, path, res.statusCode || 200, Date.now() - started);
      }),
      catchError((error: unknown) => {
        const status =
          typeof error === 'object' &&
          error &&
          'status' in error &&
          typeof (error as { status?: unknown }).status === 'number'
            ? (error as { status: number }).status
            : 500;
        this.record(req, path, status, Date.now() - started);
        return throwError(() => error);
      }),
    );
  }

  private shouldSkip(req: Request, path: string) {
    if (req.method === 'OPTIONS') return true;
    if (SKIP_EXACT.has(path)) return true;
    if (path.endsWith('/platform/health')) return true;
    if (path.includes('/platform/ops')) return true;
    if (path.includes('/platform/reports')) return true;
    return false;
  }

  private normalizePath(req: Request) {
    const routePath =
      req.route && typeof req.route.path === 'string' ? req.route.path : null;
    const raw = routePath
      ? `${req.baseUrl || ''}${routePath}`
      : (req.originalUrl || req.url || '').split('?')[0];
    const trimmed = raw.replace(/\/{2,}/g, '/');
    return trimmed.length > 255 ? trimmed.slice(0, 255) : trimmed || '/';
  }

  private record(
    req: Request,
    path: string,
    statusCode: number,
    durationMs: number,
  ) {
    const user = req.user as { userId?: string; sub?: string } | undefined;
    const tenantSlug =
      TenantContext.get()?.slug ||
      (typeof req.headers['x-tenant-slug'] === 'string'
        ? req.headers['x-tenant-slug']
        : null);

    void this.prisma.apiRequestLog
      .create({
        data: {
          method: (req.method || 'GET').slice(0, 12),
          path,
          statusCode,
          durationMs: Math.max(0, durationMs),
          tenantSlug: tenantSlug || null,
          userId: user?.userId || user?.sub || null,
          ipAddress: req.ip || null,
        },
      })
      .catch(() => undefined);
  }
}
