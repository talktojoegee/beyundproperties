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
  createCrmLeadSchema,
  listCrmLeadsSchema,
  listCrmPipelineSchema,
  moveCrmLeadStageSchema,
  updateCrmLeadSchema,
} from '@saas/validation';
import { CRM_PERMISSIONS } from '../crm.addon';
import { CrmLeadService } from '../application/crm-lead.service';

@Controller('crm/leads')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.CRM)
export class CrmLeadsController {
  constructor(private readonly leads: CrmLeadService) {}

  @Get()
  @RequirePermissions(CRM_PERMISSIONS.READ)
  list(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listCrmLeadsSchema.parse(query);
    return this.leads.list(tenant.tenantId!, parsed);
  }

  @Get('pipeline')
  @RequirePermissions(CRM_PERMISSIONS.READ)
  listByStage(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listCrmPipelineSchema.parse(query);
    return this.leads.listByStage(tenant.tenantId!, parsed);
  }

  @Get(':id')
  @RequirePermissions(CRM_PERMISSIONS.READ)
  getById(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.leads.getById(tenant.tenantId!, id);
  }

  @Post()
  @RequirePermissions(CRM_PERMISSIONS.CREATE)
  create(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createCrmLeadSchema))
    body: ReturnType<typeof createCrmLeadSchema.parse>,
  ) {
    return this.leads.create(tenant.tenantId!, body);
  }

  @Patch(':id')
  @RequirePermissions(CRM_PERMISSIONS.UPDATE)
  update(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateCrmLeadSchema))
    body: ReturnType<typeof updateCrmLeadSchema.parse>,
  ) {
    return this.leads.update(tenant.tenantId!, id, body);
  }

  @Patch(':id/stage')
  @RequirePermissions(CRM_PERMISSIONS.UPDATE)
  moveStage(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(moveCrmLeadStageSchema))
    body: ReturnType<typeof moveCrmLeadStageSchema.parse>,
  ) {
    return this.leads.moveStage(tenant.tenantId!, id, body);
  }

  @Delete(':id')
  @RequirePermissions(CRM_PERMISSIONS.DELETE)
  remove(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.leads.remove(tenant.tenantId!, id);
  }
}
