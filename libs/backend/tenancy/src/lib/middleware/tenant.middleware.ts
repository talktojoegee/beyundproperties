import { Injectable, NestMiddleware, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { API_PREFIX, PLATFORM_API_SEGMENT } from '@saas/constants';
import { TenantContext, isPlatformRoute, resolveTenantSlug } from '@saas/utils';
import { NextFunction, Request, Response } from 'express';
import { TenantService } from '../services/tenant.service';

@Injectable()
export class TenantMiddleware implements NestMiddleware {
  constructor(
    private readonly tenantService: TenantService,
    private readonly configService: ConfigService,
  ) {}

  use(req: Request, res: Response, next: NextFunction): void {
    TenantContext.run(() => {
      this.resolveTenant(req)
        .then(() => next())
        .catch(next);
    });
  }

  private async resolveTenant(req: Request): Promise<void> {
    const platformPrefix = `/${API_PREFIX}/${PLATFORM_API_SEGMENT}`;
    if (isPlatformRoute(req.path, platformPrefix)) {
      TenantContext.patch({ bypass: true });
      return;
    }

    const rootDomain = this.configService.get<string>(
      'ROOT_DOMAIN',
      'localhost',
    );
    const slug = resolveTenantSlug(req, rootDomain);
    if (!slug) {
      return;
    }

    try {
      const tenant = await this.tenantService.resolveForRequest(slug);
      TenantContext.patch({
        tenantId: tenant.id,
        slug: tenant.slug,
        name: tenant.name,
        status: tenant.status,
        config: tenant.config,
        branding: tenant.branding,
      });
    } catch (error) {
      if (error instanceof NotFoundException) {
        return;
      }
      throw error;
    }
  }
}
