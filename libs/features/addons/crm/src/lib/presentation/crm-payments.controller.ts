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
  createCrmPaymentSchema,
  crmPaymentStatsSchema,
  listCrmPaymentsSchema,
  updateCrmPaymentSchema,
} from '@saas/validation';
import { CRM_PERMISSIONS } from '../crm.addon';
import { CrmPaymentService } from '../application/crm-payment.service';

@Controller('crm/payments')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.CRM)
export class CrmPaymentsController {
  constructor(private readonly payments: CrmPaymentService) {}

  @Get()
  @RequirePermissions(CRM_PERMISSIONS.READ)
  list(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listCrmPaymentsSchema.parse(query);
    return this.payments.list(tenant.tenantId!, parsed);
  }

  @Get('stats')
  @RequirePermissions(CRM_PERMISSIONS.READ)
  stats(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = crmPaymentStatsSchema.parse(query);
    return this.payments.getStats(tenant.tenantId!, parsed);
  }

  @Post()
  @RequirePermissions(CRM_PERMISSIONS.CREATE)
  create(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createCrmPaymentSchema))
    body: ReturnType<typeof createCrmPaymentSchema.parse>,
  ) {
    return this.payments.create(tenant.tenantId!, body);
  }

  @Get(':id/receipt')
  @RequirePermissions(CRM_PERMISSIONS.READ)
  receipt(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.payments.getReceipt(tenant.tenantId!, id);
  }

  @Patch(':id')
  @RequirePermissions(CRM_PERMISSIONS.UPDATE)
  update(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateCrmPaymentSchema))
    body: ReturnType<typeof updateCrmPaymentSchema.parse>,
  ) {
    return this.payments.update(tenant.tenantId!, id, body);
  }

  @Delete(':id')
  @RequirePermissions(CRM_PERMISSIONS.DELETE)
  remove(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.payments.remove(tenant.tenantId!, id);
  }
}
