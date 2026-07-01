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
import { ADDON_SLUGS } from '@saas/constants';
import { RequireAddon } from '@saas/marketplace';
import { RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import {
  createCrmContactSchema,
  listCrmContactsSchema,
  updateCrmContactSchema,
} from '@saas/validation';
import { CRM_PERMISSIONS } from '../crm.addon';
import { CrmContactService } from '../application/crm-contact.service';

@Controller('crm/contacts')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.CRM)
export class CrmContactsController {
  constructor(private readonly contacts: CrmContactService) {}

  @Get()
  @RequirePermissions(CRM_PERMISSIONS.READ)
  list(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listCrmContactsSchema.parse(query);
    return this.contacts.list(tenant.tenantId!, parsed);
  }

  @Get(':id')
  @RequirePermissions(CRM_PERMISSIONS.READ)
  getById(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.contacts.getById(tenant.tenantId!, id);
  }

  @Post()
  @RequirePermissions(CRM_PERMISSIONS.CREATE)
  create(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createCrmContactSchema))
    body: ReturnType<typeof createCrmContactSchema.parse>,
  ) {
    return this.contacts.create(tenant.tenantId!, body);
  }

  @Patch(':id')
  @RequirePermissions(CRM_PERMISSIONS.UPDATE)
  update(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateCrmContactSchema))
    body: ReturnType<typeof updateCrmContactSchema.parse>,
  ) {
    return this.contacts.update(tenant.tenantId!, id, body);
  }

  @Delete(':id')
  @RequirePermissions(CRM_PERMISSIONS.DELETE)
  remove(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.contacts.remove(tenant.tenantId!, id);
  }
}
