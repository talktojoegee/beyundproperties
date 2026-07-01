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
  createCrmPipelineStageSchema,
  listCrmPipelineStagesSchema,
  updateCrmPipelineStageSchema,
} from '@saas/validation';
import { CRM_PERMISSIONS } from '../crm.addon';
import { CrmPipelineStageService } from '../application/crm-pipeline-stage.service';

@Controller('crm/pipeline-stages')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.CRM)
export class CrmPipelineStagesController {
  constructor(private readonly stages: CrmPipelineStageService) {}

  @Get()
  @RequirePermissions(CRM_PERMISSIONS.READ)
  list(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listCrmPipelineStagesSchema.parse(query);
    return this.stages.list(tenant.tenantId!, parsed);
  }

  @Get('all')
  @RequirePermissions(CRM_PERMISSIONS.READ)
  listAll(@CurrentTenant() tenant: TenantContextData) {
    return this.stages.listAll(tenant.tenantId!);
  }

  @Post()
  @RequirePermissions(CRM_PERMISSIONS.UPDATE)
  create(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createCrmPipelineStageSchema))
    body: ReturnType<typeof createCrmPipelineStageSchema.parse>,
  ) {
    return this.stages.create(tenant.tenantId!, body);
  }

  @Patch(':id')
  @RequirePermissions(CRM_PERMISSIONS.UPDATE)
  update(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateCrmPipelineStageSchema))
    body: ReturnType<typeof updateCrmPipelineStageSchema.parse>,
  ) {
    return this.stages.update(tenant.tenantId!, id, body);
  }

  @Delete(':id')
  @RequirePermissions(CRM_PERMISSIONS.DELETE)
  remove(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.stages.remove(tenant.tenantId!, id);
  }
}
