import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '@saas/auth';
import { ZodBody } from '@saas/backend-core';
import { PERMISSIONS } from '@saas/constants';
import type { AuthenticatedUser } from '@saas/domain-identity';
import { RequireAdminPermissions } from '@saas/permissions';
import {
  listSupportTicketsSchema,
  replySupportTicketSchema,
  updateSupportTicketSchema,
} from '@saas/validation';
import { SkipTenant } from '../decorators/tenant.decorators';
import { SupportTicketService } from '../services/support-ticket.service';

@Controller('platform/support/tickets')
@SkipTenant()
export class PlatformSupportController {
  constructor(private readonly support: SupportTicketService) {}

  @Get()
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_SUPPORT_READ)
  list(@Query() query: Record<string, string>) {
    return this.support.listPlatformTickets(
      listSupportTicketsSchema.parse(query),
    );
  }

  @Get(':id')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_SUPPORT_READ)
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.support.getPlatformTicket(id);
  }

  @Post(':id/messages')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_SUPPORT_WRITE)
  reply(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(replySupportTicketSchema))
    body: ReturnType<typeof replySupportTicketSchema.parse>,
  ) {
    return this.support.replyPlatformTicket(user.userId, id, body);
  }

  @Patch(':id')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_SUPPORT_WRITE)
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateSupportTicketSchema))
    body: ReturnType<typeof updateSupportTicketSchema.parse>,
  ) {
    return this.support.updatePlatformTicket(user.userId, id, body);
  }
}
