import { Body, Controller, Post } from '@nestjs/common';
import { ZodBody } from '@saas/backend-core';
import { CurrentUser } from '@saas/auth';
import { ADDON_SLUGS } from '@saas/constants';
import { AuthenticatedUser } from '@saas/domain-identity';
import { RequireAddon } from '@saas/marketplace';
import { RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import { sendCrmMessageSchema } from '@saas/validation';
import { CRM_PERMISSIONS } from '../crm.addon';
import { CrmMessageService } from '../application/crm-message.service';

@Controller('crm/messages')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.CRM)
export class CrmMessagesController {
  constructor(private readonly messages: CrmMessageService) {}

  @Post()
  @RequirePermissions(CRM_PERMISSIONS.CREATE)
  send(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(sendCrmMessageSchema))
    body: ReturnType<typeof sendCrmMessageSchema.parse>,
  ) {
    return this.messages.send(tenant.tenantId!, body, user.membershipId);
  }
}
