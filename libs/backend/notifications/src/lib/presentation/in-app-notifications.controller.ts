import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { AuthenticatedUser } from '@saas/domain-identity';
import { RequireTenant } from '@saas/tenancy/decorators';
import { TenantContext } from '@saas/utils';
import { InAppNotificationService } from '../application/in-app-notification.service';

@Controller('notifications')
@RequireTenant()
export class InAppNotificationsController {
  constructor(private readonly notifications: InAppNotificationService) {}

  @Get()
  list(
    @Req() req: { user: AuthenticatedUser },
    @Query('limit') limit?: string,
    @Query('unreadOnly') unreadOnly?: string,
  ) {
    const tenant = TenantContext.getOrThrow();
    return this.notifications.listForUser(tenant.tenantId!, req.user.userId, {
      limit: limit ? Number(limit) : undefined,
      unreadOnly: unreadOnly === '1' || unreadOnly === 'true',
    });
  }

  @Get('unread-count')
  async unreadCount(@Req() req: { user: AuthenticatedUser }) {
    const tenant = TenantContext.getOrThrow();
    const count = await this.notifications.unreadCount(
      tenant.tenantId!,
      req.user.userId,
    );
    return { unreadCount: count };
  }

  @Post('read-all')
  markAllRead(@Req() req: { user: AuthenticatedUser }) {
    const tenant = TenantContext.getOrThrow();
    return this.notifications.markAllRead(tenant.tenantId!, req.user.userId);
  }

  @Post(':id/read')
  markRead(
    @Req() req: { user: AuthenticatedUser },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const tenant = TenantContext.getOrThrow();
    return this.notifications.markRead(tenant.tenantId!, req.user.userId, id);
  }
}
