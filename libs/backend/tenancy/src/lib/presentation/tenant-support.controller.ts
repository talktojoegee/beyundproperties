import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '@saas/auth';
import { ZodBody } from '@saas/backend-core';
import { PERMISSIONS } from '@saas/constants';
import type { AuthenticatedUser } from '@saas/domain-identity';
import { RequirePermissions } from '@saas/permissions/decorators';
import type { TenantContextData } from '@saas/utils';
import {
  createSupportTicketSchema,
  listSupportTicketsSchema,
  replySupportTicketSchema,
} from '@saas/validation';
import { CurrentTenant } from '../decorators/current-tenant.decorator';
import { RequireTenant } from '../decorators/tenant.decorators';
import { SupportTicketService } from '../services/support-ticket.service';

@Controller('support/tickets')
@RequireTenant()
export class TenantSupportController {
  constructor(private readonly support: SupportTicketService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.TENANT_READ)
  list(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.support.listTenantTickets(
      tenant.tenantId!,
      listSupportTicketsSchema.parse(query),
    );
  }

  @Post()
  @RequirePermissions(PERMISSIONS.TENANT_READ)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createSupportTicketSchema))
    body: ReturnType<typeof createSupportTicketSchema.parse>,
  ) {
    return this.support.createTenantTicket(
      tenant.tenantId!,
      user.membershipId!,
      body,
    );
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.TENANT_READ)
  get(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.support.getTenantTicket(tenant.tenantId!, id);
  }

  @Post(':id/messages')
  @RequirePermissions(PERMISSIONS.TENANT_READ)
  reply(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(replySupportTicketSchema))
    body: ReturnType<typeof replySupportTicketSchema.parse>,
  ) {
    return this.support.replyTenantTicket(
      tenant.tenantId!,
      user.membershipId!,
      id,
      body,
    );
  }
}
