import {
  UnauthorizedException,
  SetMetadata,
  createParamDecorator,
  type ExecutionContext,
  type CanActivate,
} from '@nestjs/common';
import type { AuthenticatedUser } from '@saas/domain-identity';

export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

/**
 * Maps workspace AuthenticatedUser → portable `{ sub }` shape.
 * Portable youtube-thumbnail treats `sub` as the billing/owner id (membershipId).
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): { sub: string } => {
    const req = ctx.switchToHttp().getRequest<{ user?: AuthenticatedUser }>();
    const user = req.user;
    const sub = user?.membershipId || user?.userId;
    if (!sub) {
      throw new UnauthorizedException('Authentication required');
    }
    return { sub: String(sub) };
  },
);

/**
 * Passthrough guard — global JwtAuthGuard already authenticated the request.
 * Kept so portable `@UseGuards(JwtAuthGuard)` continues to compile.
 */
export class JwtAuthGuard implements CanActivate {
  canActivate(_context: ExecutionContext): boolean {
    return true;
  }
}
