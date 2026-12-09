import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { TokenService } from '@saas/auth';
import { PrismaService } from '@saas/database';

export interface PortalResidentContext {
  residentId: string;
  tenantId: string;
  tenantSlug?: string;
  email: string;
}

@Injectable()
export class ResidentPortalGuard implements CanActivate {
  constructor(
    private readonly tokens: TokenService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{
      headers: { authorization?: string };
      portalResident?: PortalResidentContext;
    }>();
    const header = request.headers.authorization;
    const token = header?.startsWith('Bearer ')
      ? header.slice('Bearer '.length)
      : null;
    if (!token) {
      throw new UnauthorizedException('Authentication required');
    }

    let payload;
    try {
      payload = this.tokens.verifyAccessToken(token);
    } catch {
      throw new UnauthorizedException('Authentication required');
    }

    if (
      payload.typ !== 'resident_portal' ||
      !payload.sub ||
      !payload.tenantId
    ) {
      throw new UnauthorizedException('Authentication required');
    }

    const access = await this.prisma.residentPortalAccess.findFirst({
      where: {
        residentId: payload.sub,
        tenantId: payload.tenantId,
        enabled: true,
      },
    });
    if (!access) {
      throw new UnauthorizedException('Portal access is no longer active');
    }

    request.portalResident = {
      residentId: payload.sub,
      tenantId: payload.tenantId,
      tenantSlug: payload.tenantSlug,
      email: payload.email,
    };
    return true;
  }
}

export const CurrentPortalResident = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): PortalResidentContext => {
    const request = ctx.switchToHttp().getRequest<{
      portalResident?: PortalResidentContext;
    }>();
    if (!request.portalResident) {
      throw new UnauthorizedException('Authentication required');
    }
    return request.portalResident;
  },
);
