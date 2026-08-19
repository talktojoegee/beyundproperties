import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '@saas/database';
import { AuthenticatedUser } from '@saas/domain-identity';
import { ADMIN_PERMISSIONS_KEY } from '../decorators/admin-permissions.decorator';

@Injectable()
export class AdminPermissionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<string[]>(
      ADMIN_PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!required || required.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{ user?: AuthenticatedUser }>();
    const user = request.user;

    // JwtAuthGuard may attach later; defer until then.
    if (!user) {
      return true;
    }

    const adminUserId = user.userId;
    if (!adminUserId) {
      throw new UnauthorizedException('Authentication required');
    }

    const admin = await this.prisma.adminUser.findUnique({
      where: { id: adminUserId },
      select: { id: true, status: true },
    });

    if (!admin) {
      throw new UnauthorizedException('Admin account not found');
    }
    if (admin.status !== 'active') {
      throw new ForbiddenException('Admin account is not active');
    }

    const roles = await this.prisma.adminUserRole.findMany({
      where: { adminUserId },
      include: {
        role: {
          include: {
            permissions: { include: { permission: true } },
          },
        },
      },
    });

    const granted = new Set<string>();
    for (const ur of roles) {
      if (ur.role.deletedAt) continue;
      for (const rp of ur.role.permissions) {
        granted.add(rp.permission.slug);
      }
    }

    const ok = required.every((p) => granted.has(p));
    if (!ok) {
      throw new ForbiddenException('Insufficient admin permissions');
    }

    return true;
  }
}

