import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthenticatedUser } from '@saas/domain-identity';
import { TenantContext } from '@saas/utils';
import { RoleService } from '../application/role.service';
import {
  PERMISSIONS_KEY,
  PERMISSIONS_MODE_KEY,
  PermissionsMode,
} from '../decorators/permissions.decorator';

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly roleService: RoleService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!required || required.length === 0) {
      return true;
    }

    if (TenantContext.bypass) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{
      user?: AuthenticatedUser;
    }>();

    const user = request.user;
    // JwtAuthGuard may run after this global guard; defer auth until user is attached.
    if (!user) {
      return true;
    }

    if (!user.membershipId) {
      throw new UnauthorizedException(
        'Authentication with tenant membership required',
      );
    }

    const mode =
      this.reflector.getAllAndOverride<PermissionsMode>(PERMISSIONS_MODE_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? 'all';

    let allowed = await this.roleService.hasPermissions(
      user.membershipId,
      required,
      mode,
    );

    if (!allowed && user.tenantId) {
      await this.roleService.syncMembershipAccess(
        user.membershipId,
        user.tenantId,
      );
      allowed = await this.roleService.hasPermissions(
        user.membershipId,
        required,
        mode,
      );
    }

    if (!allowed) {
      throw new ForbiddenException('Insufficient permissions');
    }

    return true;
  }
}
