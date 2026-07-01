import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ZodBody } from '@saas/backend-core';
import { CurrentUser } from '@saas/auth';
import { ADDON_SLUGS } from '@saas/constants';
import { AuthenticatedUser } from '@saas/domain-identity';
import { RequireAddon } from '@saas/marketplace';
import { RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import {
  createCrmActivitySchema,
  listCrmActivitiesSchema,
  updateCrmActivitySchema,
} from '@saas/validation';
import { CRM_PERMISSIONS } from '../crm.addon';
import { CrmActivityService } from '../application/crm-activity.service';

@Controller('crm/activities')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.CRM)
export class CrmActivitiesController {
  constructor(private readonly activities: CrmActivityService) {}

  @Get()
  @RequirePermissions(CRM_PERMISSIONS.READ)
  list(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listCrmActivitiesSchema.parse(query);
    return this.activities.list(tenant.tenantId!, parsed);
  }

  @Post()
  @RequirePermissions(CRM_PERMISSIONS.CREATE)
  create(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(createCrmActivitySchema))
    body: ReturnType<typeof createCrmActivitySchema.parse>,
  ) {
    return this.activities.create(tenant.tenantId!, body, user.membershipId);
  }

  @Patch(':id')
  @RequirePermissions(CRM_PERMISSIONS.UPDATE)
  update(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateCrmActivitySchema))
    body: ReturnType<typeof updateCrmActivitySchema.parse>,
  ) {
    return this.activities.update(tenant.tenantId!, id, body);
  }

  @Delete(':id')
  @RequirePermissions(CRM_PERMISSIONS.DELETE)
  remove(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.activities.remove(tenant.tenantId!, id);
  }
}
