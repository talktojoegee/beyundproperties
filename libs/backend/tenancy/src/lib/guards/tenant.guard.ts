import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthenticatedUser } from '@saas/domain-identity';
import { TenantContext } from '@saas/utils';
import {
  REQUIRE_TENANT_KEY,
  SKIP_TENANT_KEY,
} from '../decorators/tenant.decorators';
import { TenantService } from '../services/tenant.service';

@Injectable()
export class TenantGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tenantService: TenantService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const skipTenant = this.reflector.getAllAndOverride<boolean>(
      SKIP_TENANT_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (skipTenant) {
      return true;
    }

    const requireTenant = this.reflector.getAllAndOverride<boolean>(
      REQUIRE_TENANT_KEY,
      [context.getHandler(), context.getClass()],
    );

    const request = context.switchToHttp().getRequest<{
      user?: AuthenticatedUser;
    }>();

    let tenantCtx = TenantContext.get();

    if (tenantCtx?.bypass) {
      return true;
    }

    const user = request.user;

    if (requireTenant && !tenantCtx?.tenantId && user) {
      await this.resolveTenantFromUser(user);
      tenantCtx = TenantContext.get();
    }

    if (requireTenant && !tenantCtx?.tenantId) {
      throw new BadRequestException(
        'Tenant context is required. Provide X-Tenant-Slug header or use a tenant subdomain.',
      );
    }
    if (!user || !tenantCtx?.tenantId) {
      return true;
    }

    if (user.tenantId && user.tenantId !== tenantCtx.tenantId) {
      throw new ForbiddenException(
        'Token tenant does not match request tenant',
      );
    }

    const isMember = await this.tenantService.verifyMembership(
      user.userId,
      tenantCtx.tenantId,
    );

    if (!isMember) {
      throw new ForbiddenException('You are not a member of this tenant');
    }

    return true;
  }

  private async resolveTenantFromUser(user: AuthenticatedUser): Promise<void> {
    const tenant = user.tenantSlug
      ? await this.tenantService.resolveForRequest(user.tenantSlug)
      : user.tenantId
        ? await this.tenantService.resolveById(user.tenantId)
        : null;

    if (!tenant) {
      return;
    }

    TenantContext.patch({
      tenantId: tenant.id,
      slug: tenant.slug,
      name: tenant.name,
      status: tenant.status,
      config: tenant.config,
      branding: tenant.branding,
    });
  }
}
