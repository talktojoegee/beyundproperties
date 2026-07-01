import { ExecutionContext, createParamDecorator } from '@nestjs/common';
import { AuthenticatedUser } from '@saas/domain-identity';

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedUser => {
    const request = ctx
      .switchToHttp()
      .getRequest<{ user: AuthenticatedUser }>();
    return request.user;
  },
);

export const RequestContext = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<{
      ip: string;
      headers: Record<string, string | string[] | undefined>;
    }>();

    const userAgent = request.headers['user-agent'];
    return {
      ipAddress: request.ip,
      userAgent: Array.isArray(userAgent) ? userAgent[0] : userAgent,
      deviceName: undefined,
      deviceType: undefined,
    };
  },
);
